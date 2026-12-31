import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zDocumentStepRequest,
  zDocumentStepWithReasonRequest,
  zEnterStockCountRequest,
  zGetStockCountPath,
  zListStockCountsQuery,
  zOpenStockCountRequest,
} from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { toIdempotentRequest } from '#mock-api/http/idempotent-request.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { StockCountOpener } from '#mock-api/inventory/stock-count-opener.ts'
import type { StockCountService } from '#mock-api/inventory/stock-count-service.ts'

interface CountServices {
  readonly opener: StockCountOpener
  readonly counts: StockCountService
}

export function createStockCountHandlers(
  sessions: SessionService,
  { opener, counts }: CountServices,
): HttpHandler[] {
  return [
    http.get(
      '/v1/stock-counts',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await counts.list(actor, readQuery(request, zListStockCountsQuery))),
      ),
    ),

    http.post(
      '/v1/stock-counts',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const body = await readBody(request, zOpenStockCountRequest)
        const id = await opener.open(actor, body, toIdempotentRequest(request, actor, body))
        return HttpResponse.json(await counts.get(actor, id), { status: 201 })
      }),
    ),

    http.get(
      '/v1/stock-counts/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await counts.get(actor, parseInput(params, zGetStockCountPath).id)),
      ),
    ),

    http.patch(
      '/v1/stock-counts/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetStockCountPath)
        return HttpResponse.json(
          await counts.enter(actor, id, await readBody(request, zEnterStockCountRequest)),
        )
      }),
    ),

    http.post(
      '/v1/stock-counts/:id/submit',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetStockCountPath)
        const body = await readBody(request, zDocumentStepRequest)
        return HttpResponse.json(await counts.submit(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/stock-counts/:id/approve',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetStockCountPath)
        const body = await readBody(request, zDocumentStepRequest)
        const idempotent = toIdempotentRequest(request, actor, body)
        return HttpResponse.json(await counts.approve(actor, { id, ...body }, idempotent))
      }),
    ),

    http.post(
      '/v1/stock-counts/:id/reject',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetStockCountPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await counts.reject(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/stock-counts/:id/cancel',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetStockCountPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await counts.cancel(actor, { id, ...body }))
      }),
    ),
  ]
}
