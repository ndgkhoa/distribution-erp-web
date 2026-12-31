import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import { zListStockMovementsQuery, zListStockQuery } from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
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
      '/v1/stock-movements',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await movements.list(actor, readQuery(request, zListStockMovementsQuery))),
      ),
    ),
  ]
}
