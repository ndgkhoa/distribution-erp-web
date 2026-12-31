import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import { zSearchQuery } from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { SearchService } from '#mock-api/search/search-service.ts'

export function createSearchHandlers(sessions: SessionService, service: SearchService): HttpHandler[] {
  return [
    http.get(
      '/v1/search',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await service.search(actor, readQuery(request, zSearchQuery).q)),
      ),
    ),
  ]
}
