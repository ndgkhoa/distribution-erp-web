import type { Clock } from '#kernel/clock.ts'
import type { Database } from '#mock-api/database.ts'

interface HistoryChange {
  readonly field: string
  readonly from: unknown
  readonly to: unknown
}

export interface HistoryEntry {
  readonly documentId: string
  readonly actorId: string
  readonly action: string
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
