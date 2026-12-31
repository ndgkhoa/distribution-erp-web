import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zCreatePartnerRequest,
  zDeletePartnerPath,
  zExportPartnersQuery,
  zGetPartnerPath,
  zListPartnersQuery,
  zUpdatePartnerPath,
  zUpdatePartnerRequest,
} from '#mock-api/generated/zod.gen.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import { PARTNER_COLUMNS } from '#mock-api/partners/partner-export.ts'
import type { PartnerService } from '#mock-api/partners/partner-service.ts'

export function createPartnerHandlers(sessions: SessionService, partners: PartnerService): HttpHandler[] {
  return [
    http.get(
      '/v1/partners',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await partners.list(actor, readQuery(request, zListPartnersQuery))),
      ),
    ),

    http.get(
      '/v1/partners/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportPartnersQuery)
        const page = await partners.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('partners', PARTNER_COLUMNS, page)
      }),
    ),

    http.post(
      '/v1/partners',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const created = await partners.create(actor, await readBody(request, zCreatePartnerRequest))
        return HttpResponse.json(created, { status: 201 })
      }),
    ),

    http.get(
      '/v1/partners/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) =>
        HttpResponse.json(await partners.get(actor, parseInput(params, zGetPartnerPath).id)),
      ),
    ),

    http.patch(
      '/v1/partners/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zUpdatePartnerPath)
        return HttpResponse.json(
          await partners.update(actor, id, await readBody(request, zUpdatePartnerRequest)),
        )
      }),
    ),

    http.delete(
      '/v1/partners/:id',
      authenticatedEndpoint(sessions, async ({ params }, actor) => {
        await partners.delete(actor, parseInput(params, zDeletePartnerPath).id)
        return new HttpResponse(null, { status: 204 })
      }),
    ),
  ]
}
