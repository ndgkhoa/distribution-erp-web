import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zCreateReferenceRequest,
  zDeleteUnitPath,
  zUpdateReferenceRequest,
  zUpdateUnitPath,
} from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { ReferenceService } from '#mock-api/settings/reference-service.ts'

type ReferencePath = '/v1/categories' | '/v1/units'

export function createReferenceHandlers(
  sessions: SessionService,
  path: ReferencePath,
  references: ReferenceService,
): HttpHandler[] {
  return [
    http.get(
      path,
      authenticatedEndpoint(sessions, async () => HttpResponse.json(await references.list())),
    ),

    http.post(
      path,
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const created = await references.create(actor, await readBody(request, zCreateReferenceRequest))
        return HttpResponse.json(created, { status: 201 })
      }),
    ),

    http.patch(
      `${path}/:id`,
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zUpdateUnitPath)
        const changes = await readBody(request, zUpdateReferenceRequest)
        return HttpResponse.json(await references.update(actor, id, changes))
      }),
    ),

    http.delete(
      `${path}/:id`,
      authenticatedEndpoint(sessions, async ({ params }, actor) => {
        await references.delete(actor, parseInput(params, zDeleteUnitPath).id)
        return new HttpResponse(null, { status: 204 })
      }),
    ),
  ]
}
