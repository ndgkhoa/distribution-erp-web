import type { Clock } from '#kernel/clock.ts'
import type { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { shareAmount } from '#mock-api/documents/order-lines.ts'
import type { RejectedOutcome } from '#mock-api/generated/types.gen.ts'
import { StockLedger } from '#mock-api/inventory/stock-ledger.ts'
import type { StockDocumentReference } from '#mock-api/inventory/stock-movement-record.ts'
import type { GoodsReceipt } from '#mock-api/purchasing/goods-receipt.ts'
import { requireOpen } from '#mock-api/purchasing/goods-receipt-planner.ts'
import { GoodsReceiptRepository } from '#mock-api/purchasing/goods-receipt-repository.ts'
import type { PurchaseOrder } from '#mock-api/purchasing/purchase-order.ts'
import { PurchaseOrderRepository } from '#mock-api/purchasing/purchase-order-repository.ts'

export class GoodsReceiptPosting {
  private readonly clock: Clock
  private readonly receipts: GoodsReceiptRepository
  private readonly orders: PurchaseOrderRepository
  private readonly history: DocumentHistory
  private readonly ledger: StockLedger

  constructor(database: Database, clock: Clock) {
    this.clock = clock
    this.receipts = new GoodsReceiptRepository(database)
    this.orders = new PurchaseOrderRepository(database)
    this.history = new DocumentHistory(database, clock)
    this.ledger = new StockLedger(database, clock)
  }

  async loadOrder(receipt: GoodsReceipt): Promise<PurchaseOrder> {
    const { orderId } = receipt.toProps()
    const order = await this.orders.find(orderId)
    if (!order) throw new Error(`A receipt names the missing order ${orderId}`)
    return order
  }

  async post(receipt: GoodsReceipt, actorId: string): Promise<void> {
    const order = await this.loadOrder(receipt)
    requireOpen(order, receipt.toProps().lines)
    const values = await this.valueAccepted(receipt, order)
    order.receive(receipt.accepted)
    const changes = receipt.post(values, this.clock().toISOString())
    await this.ledger.post(toReference(receipt, actorId), changes)
    await this.orders.save(order)
    await this.history.record({
      documentId: receipt.toProps().orderId,
      actorId,
      action: 'receive',
      changes: [{ field: 'receipt', from: null, to: receipt.toProps().number }],
    })
  }

  async removeRejected(receipt: GoodsReceipt, outcome: RejectedOutcome, actorId: string): Promise<void> {
    await this.ledger.post(toReference(receipt, actorId), receipt.removeRejected(outcome))
  }

  async cancel(receipt: GoodsReceipt, actorId: string): Promise<void> {
    const wasPosted = receipt.toProps().status === 'posted'
    receipt.cancel()
    if (!wasPosted) return

    const order = await this.loadOrder(receipt)
    order.takeBack(receipt.accepted)
    await this.ledger.reverse(toReference(receipt, actorId))
    await this.orders.save(order)
    await this.history.record({
      documentId: receipt.toProps().orderId,
      actorId,
      action: 'take_back',
      changes: [{ field: 'receipt', from: receipt.toProps().number, to: null }],
    })
  }

  private async valueAccepted(receipt: GoodsReceipt, order: PurchaseOrder): Promise<Map<string, number>> {
    const { id, lines } = order.toProps()
    const earlier = (await this.receipts.listPostedOf(id)).flatMap((posted) => posted.toProps().lines)
    return new Map(
      receipt.accepted.flatMap(({ productId, quantity }) => {
        const line = lines.find((candidate) => candidate.productId === productId)
        if (!line) return []
        const valued = earlier
          .filter((posted) => posted.productId === productId)
          .reduce((total, { value }) => total + (value ?? 0), 0)
        return [[productId, shareAmount(line, quantity, valued)] as const]
      }),
    )
  }
}

function toReference(receipt: GoodsReceipt, actorId: string): StockDocumentReference {
  const { id, number } = receipt.toProps()
  return { type: 'goods_receipt', id, number, actorId }
}
