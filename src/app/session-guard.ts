import type { QueryClient } from '@tanstack/vue-query'
import type { RouteLocationNormalized, RouteLocationRaw, Router } from 'vue-router'

import { getMeOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { readProblem } from '@/shared/api/problem'

const CHANGE_PASSWORD_PATH = '/change-password'

type SessionState = 'signedIn' | 'mustChangePassword' | 'signedOut' | 'unknown'

export function guardSession(router: Router, queryClient: QueryClient): void {
  router.beforeEach(async (to) => redirectFor(await readSessionState(queryClient), to) ?? true)
}

function redirectFor(state: SessionState, to: RouteLocationNormalized): RouteLocationRaw | undefined {
  switch (state) {
    case 'signedOut':
      return to.meta.isPublic ? undefined : { path: '/login', query: { next: to.fullPath } }
    case 'mustChangePassword':
      return redirectToPasswordChange(to)
    case 'signedIn':
      return isEntryPage(to) ? '/' : undefined
    case 'unknown':
      return undefined
  }
}

function redirectToPasswordChange(to: RouteLocationNormalized): RouteLocationRaw | undefined {
  if (to.path === CHANGE_PASSWORD_PATH) return undefined
  return { path: CHANGE_PASSWORD_PATH, query: { next: isEntryPage(to) ? '/' : to.fullPath } }
}

function isEntryPage(to: RouteLocationNormalized): boolean {
  return Boolean(to.meta.isPublic) || to.path === CHANGE_PASSWORD_PATH
}

async function readSessionState(queryClient: QueryClient): Promise<SessionState> {
  try {
    const me = await queryClient.query({ ...getMeOptions(), retry: false, staleTime: 'static' })
    return me.must_change_password ? 'mustChangePassword' : 'signedIn'
  } catch (error) {
    return readProblem(error)?.status === 401 ? 'signedOut' : 'unknown'
  }
}
