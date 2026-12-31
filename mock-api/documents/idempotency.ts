import { DomainError } from '#kernel/domain-error.ts'
import type { Database } from '#mock-api/database.ts'

export interface IdempotentRequest {
  readonly key: string
  readonly actorId: string
  readonly fingerprint: string
}

export interface IdempotencyRecord {
  readonly id: string
  readonly fingerprint: string
  readonly documentId: string
}

export class Idempotency {
  private readonly database: Database

  constructor(database: Database) {
    this.database = database
  }

  async createOnce(request: IdempotentRequest, create: () => Promise<string>): Promise<string> {
    const id = `${request.actorId}:${request.key}`

    return this.database.transact(async () => {
      const earlier = await this.database.idempotency.get(id)
      if (earlier && earlier.fingerprint !== request.fingerprint) {
        throw new DomainError('idempotency_key_reused')
      }
      if (earlier) return earlier.documentId

      const documentId = await create()
      await this.database.idempotency.add({ id, fingerprint: request.fingerprint, documentId })
      return documentId
    })
  }
}
