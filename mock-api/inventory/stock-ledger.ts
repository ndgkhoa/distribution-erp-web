import type { Clock } from '#kernel/clock.ts'
import type { Database } from '#mock-api/database.ts'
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

export class StockLedger {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async post(document: StockDocumentReference, changes: readonly StockChange[]): Promise<void> {
    await this.append(document, changes, false)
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
  ): Promise<void> {
    await this.database.transact(async () => {
      for (const change of changes) await this.applyChange(document, change, isReversal)
    })
  }

  private async applyChange(
    document: StockDocumentReference,
    change: StockChange,
    isReversal: boolean,
  ): Promise<void> {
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
  }
}

function applyTo(balance: StockBalance, change: StockChange): { quantity: number; value: number } {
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
