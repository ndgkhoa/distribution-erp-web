import { HttpResponse } from 'msw/http'

import { DomainError } from '#kernel/domain-error.ts'
import type { FieldError, Problem } from '#mock-api/generated/types.gen.ts'

const DEFAULT_STATUS = 422

const STATUS_BY_CODE: Readonly<Record<string, number>> = {
  validation_failed: 400,
  idempotency_key_missing: 400,
  unauthenticated: 401,
  invalid_credentials: 401,
  account_locked: 403,
  forbidden: 403,
  password_change_required: 403,
  not_found: 404,
  invalid_state: 409,
  version_conflict: 409,
  internal_error: 500,
}

export class ValidationError extends Error {
  readonly fieldErrors: readonly FieldError[]

  constructor(fieldErrors: readonly FieldError[]) {
    super('validation_failed')
    this.name = 'ValidationError'
    this.fieldErrors = fieldErrors
  }
}

export function toProblemResponse(error: unknown): Response {
  const code = codeOf(error)
  const status = STATUS_BY_CODE[code] ?? DEFAULT_STATUS
  if (code === 'internal_error') console.error(error)
  const problem: Problem = {
    type: 'about:blank',
    title: code.replaceAll('_', ' '),
    status,
    code,
    request_id: crypto.randomUUID(),
    ...(error instanceof ValidationError && { errors: [...error.fieldErrors] }),
    ...(error instanceof DomainError && { details: error.details }),
  }
  return HttpResponse.json(problem, { status, headers: { 'Content-Type': 'application/problem+json' } })
}

function codeOf(error: unknown): string {
  if (error instanceof DomainError) return error.code
  return error instanceof ValidationError ? 'validation_failed' : 'internal_error'
}
