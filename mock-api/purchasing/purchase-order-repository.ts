import type { Database } from '#mock-api/database.ts'
import { PurchaseOrder } from '#mock-api/purchasing/purchase-order.ts'

export class PurchaseOrderRepository {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async find(id: string): Promise<PurchaseOrder | undefined> {
    const props = await this.database.purchaseOrders.get(id)
    return props && PurchaseOrder.restore(props)
  }

  async listLatestFirst(): Promise<PurchaseOrder[]> {
    const orders = await this.database.purchaseOrders.orderBy('number').reverse().toArray()
    return orders.map((props) => PurchaseOrder.restore(props))
  }

  async save(order: PurchaseOrder): Promise<void> {
    await this.database.purchaseOrders.put(order.toProps())
  }
}
