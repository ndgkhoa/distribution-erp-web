import type { Database } from '#mock-api/database.ts'

export type DocumentPrefix = 'PO' | 'GR' | 'SO' | 'DO' | 'PM' | 'TF' | 'SC'

export interface DocumentSequence {
  readonly id: string
  readonly lastNumber: number
}

const NUMBER_LENGTH = 5

export class DocumentNumbers {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async next(prefix: DocumentPrefix, year: number): Promise<string> {
    const id = `${prefix}-${year}`
    const sequence = await this.database.sequences.get(id)
    const lastNumber = (sequence?.lastNumber ?? 0) + 1
    await this.database.sequences.put({ id, lastNumber })
    return `${id}-${String(lastNumber).padStart(NUMBER_LENGTH, '0')}`
  }
}
