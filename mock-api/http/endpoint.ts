import type { http } from 'msw/http'

import { DomainError } from '#kernel/domain-error.ts'
import { toProblemResponse } from '#mock-api/http/problem.ts'
import type { Actor } from '#mock-api/identity/actor.ts'
import type { SessionService } from '#mock-api/identity/session-service.ts'

interface EndpointRequest {
  readonly request: Request
  readonly params: Readonly<Record<string, string | readonly string[] | undefined>>
  readonly cookies: Readonly<Record<string, string>>
}

type PublicHandler = (input: EndpointRequest) => Promise<Response>
type AuthenticatedHandler = (input: EndpointRequest, actor: Actor) => Promise<Response>
type Resolver = Parameters<typeof http.get>[1]

export function publicEndpoint(handle: PublicHandler): Resolver {
  return async (input) => {
    try {
      return await handle(input)
    } catch (error) {
      return toProblemResponse(error)
    }
  }
}

export function authenticatedEndpoint(sessions: SessionService, handle: AuthenticatedHandler): Resolver {
  return accountEndpoint(sessions, async (input, actor) => {
    if (actor.mustChangePassword) throw new DomainError('password_change_required')
    return handle(input, actor)
  })
}

export function accountEndpoint(sessions: SessionService, handle: AuthenticatedHandler): Resolver {
  return publicEndpoint(async (input) => {
    const actor = await sessions.authenticate(readBearerToken(input.request))
    return handle(input, actor)
  })
}

function readBearerToken(request: Request): string | undefined {
  return /^Bearer (.+)$/.exec(request.headers.get('Authorization') ?? '')?.[1]
}
