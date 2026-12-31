import type { Clock } from '#kernel/clock.ts'
import { DomainError } from '#kernel/domain-error.ts'
import type { Database } from '#mock-api/database.ts'
import { loadAvailable } from '#mock-api/inventory/available-stock.ts'
import { StockBalance } from '#mock-api/inventory/stock-balance.ts'
import type { StockDocumentReference } from '#mock-api/inventory/stock-movement-record.ts'

interface StockItem {
  readonly warehouseId: string
  readonly productId: string
  readonly quantity: number
}

export type StockChange =
  | (StockItem & { readonly direction: 'in'; readonly value: number })
  | (StockItem & { readonly direction: 'found'; readonly purchasePrice: number })
  | (StockItem & { readonly direction: 'out' })
  | (StockItem & { readonly direction: 'take_back'; readonly value: number })
  | (StockItem & { readonly direction: 'move'; readonly toWarehouseId: string; readonly value?: number })

type SingleChange = Exclude<StockChange, { readonly direction: 'move' }>

export interface PostedMovement extends StockItem {
  readonly value: number
}

export class StockLedger {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async post(document: StockDocumentReference, changes: readonly StockChange[]): Promise<PostedMovement[]> {
    return this.append(document, changes, false)
  }

  async reverse(document: StockDocumentReference): Promise<void> {
    const movements = await this.database.stockMovements.where({ documentId: document.id }).toArray()
    const changes = movements
      .filter(({ isReversal }) => !isReversal)
      .toReversed()
      .map(({ warehouseId, productId, quantity, value }): StockChange => ({
        direction: quantity > 0 ? 'take_back' : 'in',
        warehouseId,
        productId,
        quantity: Math.abs(quantity),
        value: Math.abs(value),
      }))
    await this.append(document, changes, true)
  }

  private async append(
    document: StockDocumentReference,
    changes: readonly StockChange[],
    isReversal: boolean,
  ): Promise<PostedMovement[]> {
    return this.database.transact(async () => {
      const posted: PostedMovement[] = []
      for (const change of changes) {
        if (change.direction === 'move') posted.push(...(await this.move(document, change)))
        else posted.push(await this.applyChange(document, change, isReversal))
      }
      await this.requireReserved(posted.filter(({ quantity }) => quantity < 0))
      return posted
    })
  }

  private async requireReserved(leaving: readonly PostedMovement[]): Promise<void> {
    if (leaving.length === 0) return
    const available = await loadAvailable(this.database)
    for (const { warehouseId, productId } of leaving) {
      if ((available.get(`${warehouseId}/${productId}`) ?? 0) < 0) {
        throw new DomainError('stock_reserved', { warehouse_id: warehouseId, product_id: productId })
      }
    }
  }

  private async move(
    document: StockDocumentReference,
    change: Extract<StockChange, { readonly direction: 'move' }>,
  ): Promise<PostedMovement[]> {
    const { warehouseId, toWarehouseId, productId, quantity, value } = change
    const item = { warehouseId, productId, quantity }
    const leaving = await this.applyChange(
      document,
      value === undefined ? { ...item, direction: 'out' } : { ...item, direction: 'take_back', value },
      false,
    )
    const arriving = await this.applyChange(
      document,
      { ...item, warehouseId: toWarehouseId, direction: 'in', value: -leaving.value },
      false,
    )
    return [leaving, arriving]
  }

  private async applyChange(
    document: StockDocumentReference,
    change: SingleChange,
    isReversal: boolean,
  ): Promise<PostedMovement> {
    const { warehouseId, productId } = change
    const stored = await this.database.stockBalances.get([warehouseId, productId])
    const balance = stored ? StockBalance.restore(stored) : StockBalance.empty(warehouseId, productId)
    const signed = applyTo(balance, change)

    await this.database.stockBalances.put(balance.toProps())
    await this.database.stockMovements.add({
      at: this.clock().toISOString(),
      warehouseId,
      productId,
      ...signed,
      onHandAfter: balance.toProps().onHand,
      documentType: document.type,
      documentId: document.id,
      documentNumber: document.number,
      actorId: document.actorId,
      isReversal,
    })
    return { warehouseId, productId, ...signed }
  }
}

function applyTo(balance: StockBalance, change: SingleChange): { quantity: number; value: number } {
  const { quantity } = change
  switch (change.direction) {
    case 'in':
      balance.receive(quantity, change.value)
      return { quantity, value: change.value }
    case 'found':
      return { quantity, value: balance.find(quantity, change.purchasePrice) }
    case 'out':
      return { quantity: -quantity, value: -balance.issue(quantity) }
    case 'take_back':
      return { quantity: -quantity, value: -balance.takeBack(quantity, change.value) }
  }
}
