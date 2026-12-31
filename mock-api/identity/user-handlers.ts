import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import { zListUsersQuery, zUpdateUserPath, zUpdateUserRequest } from '#mock-api/generated/zod.gen.ts'
import { authenticatedEndpoint } from '#mock-api/http/endpoint.ts'
import { parseInput } from '#mock-api/http/parse-input.ts'
import { readBody } from '#mock-api/http/read-body.ts'
import { readQuery } from '#mock-api/http/read-query.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'
import type { UserService } from '#mock-api/identity/user-service.ts'

export function createUserHandlers(sessions: SessionService, users: UserService): HttpHandler[] {
  return [
    http.get(
      '/v1/users',
      authenticatedEndpoint(sessions, async ({ request }, actor) =>
        HttpResponse.json(await users.list(actor, readQuery(request, zListUsersQuery))),
      ),
    ),

    http.patch(
      '/v1/users/:id',
      authenticatedEndpoint(sessions, async ({ request, params }, actor) => {
        const { id } = parseInput(params, zUpdateUserPath)
        return HttpResponse.json(await users.update(actor, id, await readBody(request, zUpdateUserRequest)))
      }),
    ),
  ]
}
