import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zDocumentStepRequest,
  zDocumentStepWithReasonRequest,
  zExportPurchaseOrdersQuery,
  zGetPurchaseOrderPath,
  zListPurchaseOrdersQuery,
  zPurchaseOrderRequest,
  zUpdatePurchaseOrderRequest,
} from '#mock-api/generated/zod.gen.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { toIdempotentRequest } from '#mock-api/http/idempotent-request.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { PurchaseOrderCreator } from '#mock-api/purchasing/purchase-order-creator.ts'
import { PURCHASE_ORDER_COLUMNS } from '#mock-api/purchasing/purchase-order-export.ts'
import type { PurchaseOrderService } from '#mock-api/purchasing/purchase-order-service.ts'

interface OrderServices {
  readonly creator: PurchaseOrderCreator
  readonly orders: PurchaseOrderService
}

export function createPurchaseOrderHandlers(
  sessions: SessionService,
  { creator, orders }: OrderServices,
): HttpHandler[] {
  return [
    http.get(
      '/v1/purchase-orders',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await orders.list(actor, readQuery(request, zListPurchaseOrdersQuery))),
      ),
    ),

    http.get(
      '/v1/purchase-orders/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportPurchaseOrdersQuery)
        const page = await orders.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('purchase-orders', PURCHASE_ORDER_COLUMNS, page)
      }),
    ),

    http.post(
      '/v1/purchase-orders',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const body = await readBody(request, zPurchaseOrderRequest)
        const id = await creator.create(actor, body, toIdempotentRequest(request, actor, body))
        return HttpResponse.json(await orders.get(actor, id), { status: 201 })
      }),
    ),

    http.get(
      '/v1/purchase-orders/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await orders.get(actor, parseInput(params, zGetPurchaseOrderPath).id)),
      ),
    ),

    http.patch(
      '/v1/purchase-orders/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetPurchaseOrderPath)
        const { version, ...content } = await readBody(request, zUpdatePurchaseOrderRequest)
        return HttpResponse.json(await orders.edit(actor, { id, version }, content))
      }),
    ),

    http.post(
      '/v1/purchase-orders/:id/submit',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetPurchaseOrderPath)
        const body = await readBody(request, zDocumentStepRequest)
        return HttpResponse.json(await orders.submit(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/purchase-orders/:id/approve',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetPurchaseOrderPath)
        const body = await readBody(request, zDocumentStepRequest)
        return HttpResponse.json(await orders.approve(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/purchase-orders/:id/reject',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetPurchaseOrderPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await orders.reject(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/purchase-orders/:id/cancel',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetPurchaseOrderPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await orders.cancel(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/purchase-orders/:id/close',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetPurchaseOrderPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await orders.close(actor, { id, ...body }))
      }),
    ),
  ]
}
