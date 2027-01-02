import type { Database } from '#mock-api/database.ts'
import { Payment } from '#mock-api/receivables/payment.ts'

export class PaymentRepository {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async find(id: string): Promise<Payment | undefined> {
    const props = await this.database.payments.get(id)
    return props && Payment.restore(props)
  }

  async listLatestFirst(): Promise<Payment[]> {
    const payments = await this.database.payments.orderBy('number').reverse().toArray()
    return payments.map((props) => Payment.restore(props))
  }

  async listPostedOf(customerId: string): Promise<Payment[]> {
    const payments = await this.database.payments.where({ customerId }).sortBy('number')
    return payments.filter(({ status }) => status === 'posted').map((props) => Payment.restore(props))
  }

  async save(payment: Payment): Promise<void> {
    await this.database.payments.put(payment.toProps())
  }
}
