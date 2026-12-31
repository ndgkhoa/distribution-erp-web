import { DomainError } from '#kernel/domain-error.ts'
import type { IdempotentRequest } from '#mock-api/documents/idempotency.ts'
import type { Actor } from '#mock-api/identity/actor.ts'

export function toIdempotentRequest(request: Request, actor: Actor, body: unknown): IdempotentRequest {
  const key = request.headers.get('Idempotency-Key')
  if (!key) throw new DomainError('idempotency_key_missing')
  const { pathname } = new URL(request.url)
  return { key, actorId: actor.userId, fingerprint: `${request.method} ${pathname} ${JSON.stringify(body)}` }
}
