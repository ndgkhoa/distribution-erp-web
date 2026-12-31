import type { Table } from 'dexie'
import { Dexie } from 'dexie'

import type { SessionRecord, UserRecord } from '#mock-api/identity/identity-records.ts'
import type { WarehouseRecord } from '#mock-api/settings/warehouse-record.ts'

export class Database {
  readonly users: Table<UserRecord, string>
  readonly sessions: Table<SessionRecord, string>
  readonly warehouses: Table<WarehouseRecord, string>
  private readonly dexie: Dexie

  constructor(name: string) {
    this.dexie = new Dexie(name)
    this.dexie.version(1).stores({
      users: 'id, &email',
      sessions: 'id, &accessTokenHash, &refreshTokenHash, userId',
      warehouses: 'id, &code',
    })
    this.users = this.dexie.table('users')
    this.sessions = this.dexie.table('sessions')
    this.warehouses = this.dexie.table('warehouses')
  }

  async transact<Result>(work: () => Promise<Result>): Promise<Result> {
    return this.dexie.transaction('rw', this.dexie.tables, work)
  }
}
