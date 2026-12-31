import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import type { Session } from '#mock-api/generated/types.gen.ts'
import { zCreateSessionRequest } from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint, publicEndpoint } from '#mock-api/http/endpoint.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import type { SessionService, SessionTokens } from '#mock-api/identity/session-service.ts'
import { ACCESS_TOKEN_SECONDS, REFRESH_TOKEN_SECONDS } from '#mock-api/identity/session-service.ts'

const REFRESH_COOKIE = 'refresh_token'

export function createSessionHandlers(sessions: SessionService): HttpHandler[] {
  return [
    http.post(
      '/v1/sessions',
      publicEndpoint(async ({ request }) => {
        const { email, password } = await readBody(request, zCreateSessionRequest)
        return toSessionResponse(await sessions.signIn(email, password), 201)
      }),
    ),

    http.post(
      '/v1/sessions/refresh',
      publicEndpoint(async ({ cookies }) =>
        toSessionResponse(await sessions.refresh(cookies[REFRESH_COOKIE]), 200),
      ),
    ),

    http.delete(
      '/v1/sessions/current',
      authenticatedEndpoint(sessions, async (_input, actor) => {
        await sessions.signOut(actor)
        return new HttpResponse(null, { status: 204, headers: { 'Set-Cookie': toCookie('', 0) } })
      }),
    ),
  ]
}

function toSessionResponse({ accessToken, refreshToken }: SessionTokens, status: number): Response {
  const session: Session = {
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: ACCESS_TOKEN_SECONDS,
  }
  const headers = { 'Set-Cookie': toCookie(refreshToken, REFRESH_TOKEN_SECONDS) }
  return HttpResponse.json(session, { status, headers })
}

function toCookie(value: string, maxAge: number): string {
  return `${REFRESH_COOKIE}=${value}; Path=/v1/sessions; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`
}
