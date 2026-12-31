import type { HttpHandler } from 'msw/http'

import type { Clock } from '#kernel/clock.ts'
import type { Database } from '#mock-api/database.ts'
import { createProfileHandlers } from '#mock-api/identity/profile-handlers.ts'
import { ProfileService } from '#mock-api/identity/profile-service.ts'
import { createSessionHandlers } from '#mock-api/identity/session-handlers.ts'
import { SessionService } from '#mock-api/identity/session-service.ts'
import { createUserHandlers } from '#mock-api/identity/user-handlers.ts'
import { UserService } from '#mock-api/identity/user-service.ts'
import { createHealthHandlers } from '#mock-api/system/health-handlers.ts'
import { createUnknownEndpointHandlers } from '#mock-api/system/unknown-endpoint-handlers.ts'

export function createHandlers(database: Database, clock: Clock): HttpHandler[] {
  const sessions = new SessionService(database, clock)
  const profiles = new ProfileService(database)
  const users = new UserService(database)

  return [
    ...createHealthHandlers(),
    ...createSessionHandlers(sessions),
    ...createProfileHandlers(sessions, profiles),
    ...createUserHandlers(sessions, users),
    ...createUnknownEndpointHandlers(),
  ]
}
