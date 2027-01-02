import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zDocumentStepRequest,
  zDocumentStepWithReasonRequest,
  zExportSalesOrdersQuery,
  zGetSalesOrderPath,
  zListSalesOrdersQuery,
  zSalesOrderRequest,
  zUpdateSalesOrderRequest,
} from '#mock-api/generated/zod.gen.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { toIdempotentRequest } from '#mock-api/http/idempotent-request.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { SalesOrderCreator } from '#mock-api/sales/sales-order-creator.ts'
import { SALES_ORDER_COLUMNS } from '#mock-api/sales/sales-order-export.ts'
import type { SalesOrderService } from '#mock-api/sales/sales-order-service.ts'

interface OrderServices {
  readonly creator: SalesOrderCreator
  readonly orders: SalesOrderService
}

export function createSalesOrderHandlers(
  sessions: SessionService,
  { creator, orders }: OrderServices,
): HttpHandler[] {
  return [
    http.get(
      '/v1/sales-orders',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await orders.list(actor, readQuery(request, zListSalesOrdersQuery))),
      ),
    ),

    http.get(
      '/v1/sales-orders/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportSalesOrdersQuery)
        const page = await orders.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('sales-orders', SALES_ORDER_COLUMNS, page)
      }),
    ),

    http.post(
      '/v1/sales-orders',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const body = await readBody(request, zSalesOrderRequest)
        const id = await creator.create(actor, body, toIdempotentRequest(request, actor, body))
        return HttpResponse.json(await orders.get(actor, id), { status: 201 })
      }),
    ),

    http.get(
      '/v1/sales-orders/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await orders.get(actor, parseInput(params, zGetSalesOrderPath).id)),
      ),
    ),

    http.patch(
      '/v1/sales-orders/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetSalesOrderPath)
        const { version, ...content } = await readBody(request, zUpdateSalesOrderRequest)
        return HttpResponse.json(await orders.edit(actor, { id, version }, content))
      }),
    ),

    http.post(
      '/v1/sales-orders/:id/confirm',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetSalesOrderPath)
        const body = await readBody(request, zDocumentStepRequest)
        return HttpResponse.json(await orders.confirm(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/sales-orders/:id/approve-credit',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetSalesOrderPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await orders.approveCredit(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/sales-orders/:id/cancel',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetSalesOrderPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await orders.cancel(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/sales-orders/:id/close',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetSalesOrderPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await orders.close(actor, { id, ...body }))
      }),
    ),
  ]
}
