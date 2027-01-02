import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zExportReceivablesQuery,
  zGetCustomerLedgerPath,
  zGetCustomerLedgerQuery,
  zListReceivablesQuery,
} from '#mock-api/generated/zod.gen.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import { LEDGER_COLUMNS, toLedgerLines } from '#mock-api/receivables/customer-ledger-export.ts'
import { RECEIVABLE_COLUMNS } from '#mock-api/receivables/receivable-export.ts'
import type { ReceivableService } from '#mock-api/receivables/receivable-service.ts'

export function createReceivableHandlers(
  sessions: SessionService,
  receivables: ReceivableService,
): HttpHandler[] {
  return [
    http.get(
      '/v1/receivables',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await receivables.list(actor, readQuery(request, zListReceivablesQuery))),
      ),
    ),

    http.get(
      '/v1/receivables/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportReceivablesQuery)
        const page = await receivables.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('receivables', RECEIVABLE_COLUMNS, page)
      }),
    ),

    http.get(
      '/v1/customers/:id/ledger',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetCustomerLedgerPath)
        return HttpResponse.json(
          await receivables.getLedger(actor, id, readQuery(request, zGetCustomerLedgerQuery)),
        )
      }),
    ),

    http.get(
      '/v1/customers/:id/ledger/export',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zGetCustomerLedgerPath)
        const range = readQuery(request, zGetCustomerLedgerQuery)
        const items = toLedgerLines(await receivables.getLedger(actor, id, range))
        return toCsvResponse('customer-ledger', LEDGER_COLUMNS, { items, total: items.length })
      }),
    ),
  ]
}
