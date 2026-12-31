import type { QueryClient } from '@tanstack/vue-query'
import type { RouteLocationRaw, Router } from 'vue-router'

import { getMeOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { readProblem } from '@/shared/api/problem'

type SessionState = 'signedIn' | 'signedOut' | 'unknown'

export function guardSession(router: Router, queryClient: QueryClient): void {
  router.beforeEach(async (to): Promise<true | RouteLocationRaw> => {
    const state = await readSessionState(queryClient)
    if (to.meta.isPublic) return state === 'signedIn' ? '/' : true
    return state === 'signedOut' ? { path: '/login', query: { next: to.fullPath } } : true
  })
}

async function readSessionState(queryClient: QueryClient): Promise<SessionState> {
  try {
    await queryClient.query({ ...getMeOptions(), retry: false, staleTime: 'static' })
    return 'signedIn'
  } catch (error) {
    return readProblem(error)?.status === 401 ? 'signedOut' : 'unknown'
  }
}
