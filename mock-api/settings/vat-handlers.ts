import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zAddVatRatePath,
  zAddVatRateRequest,
  zDeleteVatRatePath,
  zUpdateVatRatePath,
  zUpdateVatRateRequest,
} from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { VatService } from '#mock-api/settings/vat-service.ts'

export function createVatHandlers(sessions: SessionService, vat: VatService): HttpHandler[] {
  return [
    http.get(
      '/v1/vat-categories',
      authenticatedEndpoint(sessions, async () => HttpResponse.json(await vat.list())),
    ),

    http.post(
      '/v1/vat-categories/:id/rates',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zAddVatRatePath)
        const rate = await vat.add(actor, id, await readBody(request, zAddVatRateRequest))
        return HttpResponse.json(rate, { status: 201 })
      }),
    ),

    http.patch(
      '/v1/vat-rates/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zUpdateVatRatePath)
        const { valid_to } = await readBody(request, zUpdateVatRateRequest)
        return HttpResponse.json(await vat.changeEnd(actor, id, valid_to))
      }),
    ),

    http.delete(
      '/v1/vat-rates/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) => {
        await vat.delete(actor, parseInput(params, zDeleteVatRatePath).id)
        return new HttpResponse(null, { status: 204 })
      }),
    ),
  ]
}
