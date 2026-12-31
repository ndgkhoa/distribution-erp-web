import type { HttpHandler } from 'msw/http'
import { http } from 'msw/http'

import { DomainError } from '#kernel/domain-error.ts'
import { toProblemResponse } from '#mock-api/http/problem.ts'

export function createUnknownEndpointHandlers(): HttpHandler[] {
  return [
    http.all('/v1/*', ({ request }) => {
      const { pathname } = new URL(request.url)
      return toProblemResponse(new DomainError('not_found', { endpoint: `${request.method} ${pathname}` }))
    }),
  ]
}
