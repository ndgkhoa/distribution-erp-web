import type { EntityTable, Table } from 'dexie'
import { Dexie } from 'dexie'

import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import type { DocumentSequence } from '#mock-api/documents/document-numbers.ts'
import type { IdempotencyRecord } from '#mock-api/documents/idempotency.ts'
import type { SessionRecord, UserRecord } from '#mock-api/identity/identity-records.ts'
import type { WarehouseRecord } from '#mock-api/settings/warehouse-record.ts'

const SCHEMA_VERSION = 2

export class Database {
  readonly users: Table<UserRecord, string>
  readonly sessions: Table<SessionRecord, string>
  readonly warehouses: Table<WarehouseRecord, string>
  readonly sequences: Table<DocumentSequence, string>
  readonly idempotency: Table<IdempotencyRecord, string>
  readonly history: EntityTable<HistoryRecord, 'id'>
  private readonly dexie: Dexie

  constructor(name: string) {
    this.dexie = new Dexie(name)
    this.dexie
      .version(SCHEMA_VERSION)
      .stores({
        users: 'id, &email',
        sessions: 'id, &accessTokenHash, &refreshTokenHash, userId',
        warehouses: 'id, &code',
        sequences: 'id',
        idempotency: 'id',
        history: '++id, documentId',
      })
      .upgrade((transaction) =>
        Promise.all(this.dexie.tables.map(({ name: table }) => transaction.table(table).clear())),
      )
    this.users = this.dexie.table('users')
    this.sessions = this.dexie.table('sessions')
    this.warehouses = this.dexie.table('warehouses')
    this.sequences = this.dexie.table('sequences')
    this.idempotency = this.dexie.table('idempotency')
    this.history = this.dexie.table('history')
  }

  async clear(): Promise<void> {
    await this.transact(async () => {
      await Promise.all(this.dexie.tables.map((table) => table.clear()))
    })
  }

  async transact<Result>(work: () => Promise<Result>): Promise<Result> {
    return this.dexie.transaction('rw', this.dexie.tables, work)
  }
}
