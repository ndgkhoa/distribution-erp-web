import type { HttpHandler } from 'msw/http'
import { http, HttpResponse } from 'msw/http'

import type { Health } from '#mock-api/generated/types.gen.ts'

export function createHealthHandlers(): HttpHandler[] {
  return [http.get('/v1/health', () => HttpResponse.json<Health>({ status: 'ok' }))]
}
