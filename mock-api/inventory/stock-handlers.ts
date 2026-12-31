import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import {
  zExportStockMovementsQuery,
  zExportStockQuery,
  zListStockMovementsQuery,
  zListStockQuery,
} from '#mock-api/generated/zod.gen.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import { STOCK_COLUMNS } from '#mock-api/inventory/stock-export.ts'
import { STOCK_MOVEMENT_COLUMNS } from '#mock-api/inventory/stock-movement-export.ts'
import type { StockMovementService } from '#mock-api/inventory/stock-movement-service.ts'
import type { StockService } from '#mock-api/inventory/stock-service.ts'

interface StockServices {
  readonly stock: StockService
  readonly movements: StockMovementService
}

export function createStockHandlers(
  sessions: SessionService,
  { stock, movements }: StockServices,
): HttpHandler[] {
  return [
    http.get(
      '/v1/stock',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await stock.list(actor, readQuery(request, zListStockQuery))),
      ),
    ),

    http.get(
      '/v1/stock/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportStockQuery)
        const page = await stock.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('stock', STOCK_COLUMNS, page)
      }),
    ),

    http.get(
      '/v1/stock-movements',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await movements.list(actor, readQuery(request, zListStockMovementsQuery))),
      ),
    ),

    http.get(
      '/v1/stock-movements/export',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const filters = readQuery(request, zExportStockMovementsQuery)
        const page = await movements.list(actor, { ...filters, ...EXPORT_PAGE })
        return toCsvResponse('stock-movements', STOCK_MOVEMENT_COLUMNS, page)
      }),
    ),
  ]
}
