import type { Clock } from '#kernel/clock.ts'
import type { Database } from '#mock-api/database.ts'
import type { DocumentAction, DocumentHistoryChange } from '#mock-api/generated/types.gen.ts'

export interface HistoryChange {
  readonly field: string
  readonly attribute?: NonNullable<DocumentHistoryChange['attribute']>
  readonly from: string | number | null
  readonly to: string | number | null
}

export interface HistoryEntry {
  readonly documentId: string
  readonly actorId: string
  readonly action: DocumentAction
  readonly reason?: string
  readonly changes?: readonly HistoryChange[]
}

export interface HistoryRecord extends HistoryEntry {
  readonly id: number
  readonly at: string
}

export class DocumentHistory {
  private readonly database: Database
  private readonly clock: Clock

  constructor(database: Database, clock: Clock) {
    this.database = database
    this.clock = clock
  }

  async record(entry: HistoryEntry): Promise<void> {
    await this.database.history.add({ ...entry, at: this.clock().toISOString() })
  }

  async list(documentId: string): Promise<HistoryRecord[]> {
    return this.database.history.where({ documentId }).sortBy('id')
  }
}
