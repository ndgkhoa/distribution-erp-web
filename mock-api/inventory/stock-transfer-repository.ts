import type { Database } from '#mock-api/database.ts'
import { StockTransfer } from '#mock-api/inventory/stock-transfer.ts'

export class StockTransferRepository {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async find(id: string): Promise<StockTransfer | undefined> {
    const props = await this.database.stockTransfers.get(id)
    return props && StockTransfer.restore(props)
  }

  async listLatestFirst(): Promise<StockTransfer[]> {
    const transfers = await this.database.stockTransfers.orderBy('number').reverse().toArray()
    return transfers.map((props) => StockTransfer.restore(props))
  }

  async listNaming(warehouseId: string): Promise<StockTransfer[]> {
    const transfers = await this.listLatestFirst()
    return transfers.filter((transfer) => {
      const { fromWarehouseId, toWarehouseId } = transfer.toProps()
      return [fromWarehouseId, toWarehouseId].includes(warehouseId)
    })
  }

  async save(transfer: StockTransfer): Promise<void> {
    await this.database.stockTransfers.put(transfer.toProps())
  }
}
