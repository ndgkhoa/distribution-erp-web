import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import { zChangePasswordRequest } from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import type { ProfileService } from '#mock-api/identity/profile-service.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'

export function createProfileHandlers(sessions: SessionService, profiles: ProfileService): HttpHandler[] {
  return [
    http.get(
      '/v1/me',
      authenticatedEndpoint(sessions, async (_input, actor) =>
        HttpResponse.json(await profiles.getMe(actor)),
      ),
    ),

    http.put(
      '/v1/me/password',
      authenticatedEndpoint(sessions, async ({ request }, actor) => {
        const body = await readBody(request, zChangePasswordRequest)
        await profiles.changePassword(actor, body.current_password, body.new_password)
        return new HttpResponse(null, { status: 204 })
      }),
    ),
  ]
}
