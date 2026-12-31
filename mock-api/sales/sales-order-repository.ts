import type { Database } from '#mock-api/database.ts'
import { SalesOrder } from '#mock-api/sales/sales-order.ts'

export class SalesOrderRepository {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async find(id: string): Promise<SalesOrder | undefined> {
    const props = await this.database.salesOrders.get(id)
    return props && SalesOrder.restore(props)
  }

  async listLatestFirst(): Promise<SalesOrder[]> {
    const orders = await this.database.salesOrders.orderBy('number').reverse().toArray()
    return orders.map((props) => SalesOrder.restore(props))
  }

  async save(order: SalesOrder): Promise<void> {
    await this.database.salesOrders.put(order.toProps())
  }
}
