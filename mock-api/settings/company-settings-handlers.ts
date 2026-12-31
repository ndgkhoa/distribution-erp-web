import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import { zSettings } from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { CompanySettingsService } from '#mock-api/settings/company-settings-service.ts'

export function createCompanySettingsHandlers(
  sessions: SessionService,
  settings: CompanySettingsService,
): HttpHandler[] {
  return [
    http.get(
      '/v1/settings',
      authenticatedEndpoint(sessions, async () => HttpResponse.json(await settings.get())),
    ),

    http.put(
      '/v1/settings',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await settings.update(actor, await readBody(request, zSettings))),
      ),
    ),
  ]
}
