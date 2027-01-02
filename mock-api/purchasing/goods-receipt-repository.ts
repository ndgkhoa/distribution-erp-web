import type { Database } from '#mock-api/database.ts'
import { GoodsReceipt } from '#mock-api/purchasing/goods-receipt.ts'

export class GoodsReceiptRepository {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async find(id: string): Promise<GoodsReceipt | undefined> {
    const props = await this.database.goodsReceipts.get(id)
    return props && GoodsReceipt.restore(props)
  }

  async listLatestFirst(): Promise<GoodsReceipt[]> {
    const receipts = await this.database.goodsReceipts.orderBy('number').reverse().toArray()
    return receipts.map((props) => GoodsReceipt.restore(props))
  }

  async listPostedOf(orderId: string): Promise<GoodsReceipt[]> {
    const receipts = await this.database.goodsReceipts.where({ orderId }).toArray()
    return receipts.filter(({ status }) => status === 'posted').map((props) => GoodsReceipt.restore(props))
  }

  async save(receipt: GoodsReceipt): Promise<void> {
    await this.database.goodsReceipts.put(receipt.toProps())
  }
}
