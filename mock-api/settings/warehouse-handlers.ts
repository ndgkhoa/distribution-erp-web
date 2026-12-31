import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zCreateWarehouseRequest,
  zDeleteWarehousePath,
  zUpdateReferenceRequest,
  zUpdateWarehousePath,
} from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { WarehouseService } from '#mock-api/settings/warehouse-service.ts'

export function createWarehouseHandlers(
  sessions: SessionService,
  warehouses: WarehouseService,
): HttpHandler[] {
  return [
    http.get(
      '/v1/warehouses',
      authenticatedEndpoint(sessions, async () => HttpResponse.json(await warehouses.list())),
    ),

    http.post(
      '/v1/warehouses',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const created = await warehouses.create(actor, await readBody(request, zCreateWarehouseRequest))
        return HttpResponse.json(created, { status: 201 })
      }),
    ),

    http.patch(
      '/v1/warehouses/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zUpdateWarehousePath)
        const changes = await readBody(request, zUpdateReferenceRequest)
        return HttpResponse.json(await warehouses.update(actor, id, changes))
      }),
    ),

    http.delete(
      '/v1/warehouses/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) => {
        await warehouses.delete(actor, parseInput(params, zDeleteWarehousePath).id)
        return new HttpResponse(null, { status: 204 })
      }),
    ),
  ]
}
