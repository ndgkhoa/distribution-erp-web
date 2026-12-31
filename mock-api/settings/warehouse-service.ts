import { DomainError } from '#kernel/domain-error.ts'
import type { Database } from '#mock-api/database.ts'
import type {
  CreateWarehouseRequest,
  UpdateReferenceRequest,
  Warehouse,
} from '#mock-api/generated/types.gen.ts'
import { ValidationError } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import { hasOpenDocuments, hasStockMovements, holdsStock } from '#mock-api/inventory/stock-usage.ts'
import { requireUniqueName } from '#mock-api/settings/unique-name.ts'
import type { WarehouseRecord } from '#mock-api/settings/warehouse-record.ts'

export class WarehouseService {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async list(): Promise<Warehouse[]> {
    const warehouses = await this.database.warehouses.orderBy('code').toArray()
    return warehouses.filter(({ kind }) => kind === 'storage').map(toWarehouse)
  }

  async create(actor: Actor, { code, name }: CreateWarehouseRequest): Promise<Warehouse> {
    actor.requirePermission('settings.manage')
    const quarantineId = crypto.randomUUID()
    const warehouse: WarehouseRecord = {
      id: crypto.randomUUID(),
      code,
      name: name.trim(),
      kind: 'storage',
      quarantineId,
      isActive: true,
    }

    await this.database.transact(async () => {
      if (await this.database.warehouses.get({ code })) {
        throw new ValidationError([{ field: 'code', code: 'already_used' }])
      }
      await this.save(warehouse)
    })
    return toWarehouse(warehouse)
  }

  async update(actor: Actor, id: string, changes: UpdateReferenceRequest): Promise<Warehouse> {
    actor.requirePermission('settings.manage')

    return this.database.transact(async () => {
      const warehouse = await this.database.warehouses.get(id)
      if (warehouse?.kind !== 'storage') throw new DomainError('not_found')
      if (changes.is_active === false) await this.requireNothingLeft(id)
      const changed = {
        ...warehouse,
        name: changes.name?.trim() ?? warehouse.name,
        isActive: changes.is_active ?? warehouse.isActive,
      }
      await this.save(changed)
      return toWarehouse(changed)
    })
  }

  async delete(actor: Actor, id: string): Promise<void> {
    actor.requirePermission('settings.manage')

    await this.database.transact(async () => {
      const warehouse = await this.database.warehouses.get(id)
      if (warehouse?.kind !== 'storage') throw new DomainError('not_found')
      if (await this.isInUse(id)) throw new DomainError('record_in_use')
      await this.database.warehouses.delete(id)
      if (warehouse.quarantineId) await this.database.warehouses.delete(warehouse.quarantineId)
    })
  }

  private async requireNothingLeft(id: string): Promise<void> {
    if (await holdsStock(this.database, id)) throw new DomainError('warehouse_holds_stock')
    if (await hasOpenDocuments(this.database, id)) throw new DomainError('warehouse_has_open_documents')
  }

  private async isInUse(id: string): Promise<boolean> {
    if ((await this.database.stockCounts.where({ warehouseId: id }).count()) > 0) return true
    if (await hasStockMovements(this.database, { warehouseId: id })) return true
    const users = await this.database.users.toArray()
    return users.some(({ warehouseIds }) => warehouseIds.includes(id))
  }

  private async save(warehouse: WarehouseRecord): Promise<void> {
    requireUniqueName(await this.database.warehouses.toArray(), warehouse)
    await this.database.warehouses.put(warehouse)
    if (warehouse.quarantineId) {
      await this.database.warehouses.put(toQuarantine(warehouse, warehouse.quarantineId))
    }
  }
}

function toQuarantine(warehouse: WarehouseRecord, id: string): WarehouseRecord {
  return {
    id,
    code: `${warehouse.code}-QC`,
    name: `Hàng lỗi ${warehouse.name}`,
    kind: 'quarantine',
    quarantineId: null,
    isActive: warehouse.isActive,
  }
}

function toWarehouse({ id, code, name, isActive }: WarehouseRecord): Warehouse {
  return { id, code, name, is_active: isActive }
}
