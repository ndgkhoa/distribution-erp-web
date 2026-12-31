import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zDocumentStepRequest,
  zDocumentStepWithReasonRequest,
  zGetStockTransferPath,
  zListStockTransfersQuery,
  zStockTransferRequest,
  zUpdateStockTransferRequest,
} from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { toIdempotentRequest } from '#mock-api/http/idempotent-request.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { StockTransferCreator } from '#mock-api/inventory/stock-transfer-creator.ts'
import type { StockTransferService } from '#mock-api/inventory/stock-transfer-service.ts'

interface TransferServices {
  readonly creator: StockTransferCreator
  readonly transfers: StockTransferService
}

export function createStockTransferHandlers(
  sessions: SessionService,
  { creator, transfers }: TransferServices,
): HttpHandler[] {
  return [
    http.get(
      '/v1/stock-transfers',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await transfers.list(actor, readQuery(request, zListStockTransfersQuery))),
      ),
    ),

    http.post(
      '/v1/stock-transfers',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const body = await readBody(request, zStockTransferRequest)
        const id = await creator.create(actor, body, toIdempotentRequest(request, actor, body))
        return HttpResponse.json(await transfers.get(actor, id), { status: 201 })
      }),
    ),

    http.get(
      '/v1/stock-transfers/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await transfers.get(actor, parseInput(params, zGetStockTransferPath).id)),
      ),
    ),

    http.patch(
      '/v1/stock-transfers/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetStockTransferPath)
        const { version, ...plan } = await readBody(request, zUpdateStockTransferRequest)
        return HttpResponse.json(await transfers.edit(actor, { id, version }, plan))
      }),
    ),

    http.post(
      '/v1/stock-transfers/:id/dispatch',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetStockTransferPath)
        const body = await readBody(request, zDocumentStepRequest)
        const idempotent = toIdempotentRequest(request, actor, body)
        return HttpResponse.json(await transfers.dispatch(actor, { id, ...body }, idempotent))
      }),
    ),

    http.post(
      '/v1/stock-transfers/:id/receive',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetStockTransferPath)
        const body = await readBody(request, zDocumentStepRequest)
        const idempotent = toIdempotentRequest(request, actor, body)
        return HttpResponse.json(await transfers.receive(actor, { id, ...body }, idempotent))
      }),
    ),

    http.post(
      '/v1/stock-transfers/:id/cancel',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetStockTransferPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await transfers.cancel(actor, { id, ...body }))
      }),
    ),
  ]
}
