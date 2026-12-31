import type { Table } from 'dexie'

import { DomainError } from '#kernel/domain-error.ts'
import type { Database } from '#mock-api/database.ts'
import type {
  CreateReferenceRequest,
  ReferenceRecord as ReferenceBody,
  UpdateReferenceRequest,
} from '#mock-api/generated/types.gen.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { ReferenceRecord } from '#mock-api/settings/reference-record.ts'
import { requireUniqueName } from '#mock-api/settings/unique-name.ts'

type UsageCheck = (database: Database, id: string) => Promise<boolean>

const COLLATOR = new Intl.Collator('vi')

export class ReferenceService {
  private readonly database: Database
  private readonly table: Table<ReferenceRecord, string>
  private readonly isUsed: UsageCheck

  constructor(database: Database, table: Table<ReferenceRecord, string>, isUsed: UsageCheck) {
    this.database = database
    this.table = table
    this.isUsed = isUsed
  }

  async list(): Promise<ReferenceBody[]> {
    const records = await this.table.toArray()
    return records.toSorted((a, b) => COLLATOR.compare(a.name, b.name)).map(toBody)
  }

  async create(actor: Actor, { name }: CreateReferenceRequest): Promise<ReferenceBody> {
    actor.requirePermission('settings.manage')
    return this.save({ id: crypto.randomUUID(), name: name.trim(), isActive: true })
  }

  async update(actor: Actor, id: string, changes: UpdateReferenceRequest): Promise<ReferenceBody> {
    actor.requirePermission('settings.manage')
    const record = await this.table.get(id)
    if (!record) throw new DomainError('not_found')
    return this.save({
      id,
      name: changes.name?.trim() ?? record.name,
      isActive: changes.is_active ?? record.isActive,
    })
  }

  async delete(actor: Actor, id: string): Promise<void> {
    actor.requirePermission('settings.manage')

    await this.database.transact(async () => {
      if (!(await this.table.get(id))) throw new DomainError('not_found')
      if (await this.isUsed(this.database, id)) throw new DomainError('record_in_use')
      await this.table.delete(id)
    })
  }

  private async save(record: ReferenceRecord): Promise<ReferenceBody> {
    await this.database.transact(async () => {
      requireUniqueName(await this.table.toArray(), record)
      await this.table.put(record)
    })
    return toBody(record)
  }
}

function toBody({ id, name, isActive }: ReferenceRecord): ReferenceBody {
  return { id, name, is_active: isActive }
}
