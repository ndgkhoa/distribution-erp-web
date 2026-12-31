import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import type { DashboardService } from '#mock-api/dashboard/dashboard-service.ts'
import type { WorkItemService } from '#mock-api/dashboard/work-item-service.ts'
import { zGetDashboardQuery } from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'

interface DashboardServices {
  readonly dashboard: DashboardService
  readonly workItems: WorkItemService
}

export function createDashboardHandlers(
  sessions: SessionService,
  { dashboard, workItems }: DashboardServices,
): HttpHandler[] {
  return [
    http.get(
      '/v1/dashboard',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await dashboard.get(actor, readQuery(request, zGetDashboardQuery))),
      ),
    ),

    http.get(
      '/v1/work-items',
      authenticatedEndpoint(sessions, async (_, actor) => HttpResponse.json(await workItems.list(actor))),
    ),
  ]
}
