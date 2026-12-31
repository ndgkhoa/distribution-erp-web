import type { Database } from '#mock-api/database.ts'
import { Delivery } from '#mock-api/sales/delivery.ts'

export class DeliveryRepository {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async find(id: string): Promise<Delivery | undefined> {
    const props = await this.database.deliveries.get(id)
    return props && Delivery.restore(props)
  }

  async listLatestFirst(): Promise<Delivery[]> {
    const deliveries = await this.database.deliveries.orderBy('number').reverse().toArray()
    return deliveries.map((props) => Delivery.restore(props))
  }

  async save(delivery: Delivery): Promise<void> {
    await this.database.deliveries.put(delivery.toProps())
  }

  async listPostedOf(orderId: string): Promise<Delivery[]> {
    const deliveries = await this.database.deliveries.where({ orderId }).toArray()
    return deliveries.filter(({ status }) => status === 'posted').map((props) => Delivery.restore(props))
  }
}
