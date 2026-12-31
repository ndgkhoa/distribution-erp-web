import type { Database } from '#mock-api/database.ts'
import { StockCount } from '#mock-api/inventory/stock-count.ts'

export class StockCountRepository {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async find(id: string): Promise<StockCount | undefined> {
    const props = await this.database.stockCounts.get(id)
    return props && StockCount.restore(props)
  }

  async listLatestFirst(): Promise<StockCount[]> {
    const counts = await this.database.stockCounts.orderBy('number').reverse().toArray()
    return counts.map((props) => StockCount.restore(props))
  }

  async listOpenIn(warehouseId: string): Promise<StockCount[]> {
    const counts = await this.database.stockCounts.where({ warehouseId }).toArray()
    return counts.map((props) => StockCount.restore(props)).filter(({ isOpen }) => isOpen)
  }

  async save(count: StockCount): Promise<void> {
    await this.database.stockCounts.put(count.toProps())
  }
}
