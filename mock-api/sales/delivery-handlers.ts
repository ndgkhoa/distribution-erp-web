import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zDeliveryRequest,
  zDocumentStepRequest,
  zDocumentStepWithReasonRequest,
  zExportDeliveriesQuery,
  zGetDeliveryPath,
  zListDeliveriesQuery,
  zUpdateDeliveryRequest,
} from '#mock-api/generated/zod.gen.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { toIdempotentRequest } from '#mock-api/http/idempotent-request.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { DeliveryCreator } from '#mock-api/sales/delivery-creator.ts'
import { DELIVERY_COLUMNS } from '#mock-api/sales/delivery-export.ts'
import type { DeliveryService } from '#mock-api/sales/delivery-service.ts'

interface DeliveryServices {
  readonly creator: DeliveryCreator
  readonly deliveries: DeliveryService
}

export function createDeliveryHandlers(
  sessions: SessionService,
  { creator, deliveries }: DeliveryServices,
): HttpHandler[] {
  return [
    http.get(
      '/v1/deliveries',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await deliveries.list(actor, readQuery(request, zListDeliveriesQuery))),
      ),
    ),

    http.get(
      '/v1/deliveries/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportDeliveriesQuery)
        const page = await deliveries.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('deliveries', DELIVERY_COLUMNS, page)
      }),
    ),

    http.post(
      '/v1/deliveries',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const body = await readBody(request, zDeliveryRequest)
        const id = await creator.create(actor, body, toIdempotentRequest(request, actor, body))
        return HttpResponse.json(await deliveries.get(actor, id), { status: 201 })
      }),
    ),

    http.get(
      '/v1/deliveries/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await deliveries.get(actor, parseInput(params, zGetDeliveryPath).id)),
      ),
    ),

    http.patch(
      '/v1/deliveries/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetDeliveryPath)
        const { version, ...content } = await readBody(request, zUpdateDeliveryRequest)
        return HttpResponse.json(await deliveries.edit(actor, { id, version }, content))
      }),
    ),

    http.post(
      '/v1/deliveries/:id/post',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetDeliveryPath)
        const body = await readBody(request, zDocumentStepRequest)
        const idempotent = toIdempotentRequest(request, actor, body)
        return HttpResponse.json(await deliveries.post(actor, { id, ...body }, idempotent))
      }),
    ),

    http.post(
      '/v1/deliveries/:id/cancel',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetDeliveryPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await deliveries.cancel(actor, { id, ...body }))
      }),
    ),
  ]
}
