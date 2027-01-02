import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zDocumentStepRequest,
  zDocumentStepWithReasonRequest,
  zExportGoodsReceiptsQuery,
  zGetGoodsReceiptPath,
  zGoodsReceiptRequest,
  zListGoodsReceiptsQuery,
  zUpdateGoodsReceiptRequest,
} from '#mock-api/generated/zod.gen.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { toIdempotentRequest } from '#mock-api/http/idempotent-request.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { GoodsReceiptCreator } from '#mock-api/purchasing/goods-receipt-creator.ts'
import { GOODS_RECEIPT_COLUMNS } from '#mock-api/purchasing/goods-receipt-export.ts'
import type { GoodsReceiptService } from '#mock-api/purchasing/goods-receipt-service.ts'

interface ReceiptServices {
  readonly creator: GoodsReceiptCreator
  readonly receipts: GoodsReceiptService
}

export function createGoodsReceiptHandlers(
  sessions: SessionService,
  { creator, receipts }: ReceiptServices,
): HttpHandler[] {
  return [
    http.get(
      '/v1/goods-receipts',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await receipts.list(actor, readQuery(request, zListGoodsReceiptsQuery))),
      ),
    ),

    http.get(
      '/v1/goods-receipts/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportGoodsReceiptsQuery)
        const page = await receipts.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('goods-receipts', GOODS_RECEIPT_COLUMNS, page)
      }),
    ),

    http.post(
      '/v1/goods-receipts',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const body = await readBody(request, zGoodsReceiptRequest)
        const id = await creator.create(actor, body, toIdempotentRequest(request, actor, body))
        return HttpResponse.json(await receipts.get(actor, id), { status: 201 })
      }),
    ),

    http.get(
      '/v1/goods-receipts/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await receipts.get(actor, parseInput(params, zGetGoodsReceiptPath).id)),
      ),
    ),

    http.patch(
      '/v1/goods-receipts/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetGoodsReceiptPath)
        const { version, ...content } = await readBody(request, zUpdateGoodsReceiptRequest)
        return HttpResponse.json(await receipts.edit(actor, { id, version }, content))
      }),
    ),

    http.post(
      '/v1/goods-receipts/:id/post',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetGoodsReceiptPath)
        const body = await readBody(request, zDocumentStepRequest)
        const idempotent = toIdempotentRequest(request, actor, body)
        return HttpResponse.json(await receipts.post(actor, { id, ...body }, idempotent))
      }),
    ),

    http.post(
      '/v1/goods-receipts/:id/cancel',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetGoodsReceiptPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await receipts.cancel(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/goods-receipts/:id/return-rejected',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetGoodsReceiptPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await receipts.returnRejected(actor, { id, ...body }))
      }),
    ),

    http.post(
      '/v1/goods-receipts/:id/destroy-rejected',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetGoodsReceiptPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await receipts.destroyRejected(actor, { id, ...body }))
      }),
    ),
  ]
}
