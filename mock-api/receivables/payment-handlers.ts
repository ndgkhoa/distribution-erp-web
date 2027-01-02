import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zDocumentStepWithReasonRequest,
  zExportPaymentsQuery,
  zGetPaymentPath,
  zListOpenDebtsPath,
  zListPaymentsQuery,
  zPaymentRequest,
  zReallocatePaymentRequest,
} from '#mock-api/generated/zod.gen.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { toIdempotentRequest } from '#mock-api/http/idempotent-request.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { PaymentCreator } from '#mock-api/receivables/payment-creator.ts'
import { PAYMENT_COLUMNS } from '#mock-api/receivables/payment-export.ts'
import type { PaymentService } from '#mock-api/receivables/payment-service.ts'

interface PaymentServices {
  readonly creator: PaymentCreator
  readonly payments: PaymentService
}

export function createPaymentHandlers(
  sessions: SessionService,
  { creator, payments }: PaymentServices,
): HttpHandler[] {
  return [
    http.get(
      '/v1/customers/:id/open-debts',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await payments.listOpenDebts(actor, parseInput(params, zListOpenDebtsPath).id)),
      ),
    ),

    http.get(
      '/v1/payments',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await payments.list(actor, readQuery(request, zListPaymentsQuery))),
      ),
    ),

    http.get(
      '/v1/payments/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportPaymentsQuery)
        const page = await payments.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('payments', PAYMENT_COLUMNS, page)
      }),
    ),

    http.post(
      '/v1/payments',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const body = await readBody(request, zPaymentRequest)
        const id = await creator.create(actor, body, toIdempotentRequest(request, actor, body))
        return HttpResponse.json(await payments.get(actor, id), { status: 201 })
      }),
    ),

    http.get(
      '/v1/payments/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await payments.get(actor, parseInput(params, zGetPaymentPath).id)),
      ),
    ),

    http.post(
      '/v1/payments/:id/reallocate',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetPaymentPath)
        const { version, allocations } = await readBody(request, zReallocatePaymentRequest)
        const wanted = allocations.map(({ delivery_id, amount }) => ({ deliveryId: delivery_id, amount }))
        return HttpResponse.json(await payments.reallocate(actor, { id, version }, wanted))
      }),
    ),

    http.post(
      '/v1/payments/:id/cancel',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetPaymentPath)
        const body = await readBody(request, zDocumentStepWithReasonRequest)
        return HttpResponse.json(await payments.cancel(actor, { id, ...body }))
      }),
    ),
  ]
}
