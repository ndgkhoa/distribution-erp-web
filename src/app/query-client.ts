import { QueryClient } from '@tanstack/vue-query'

import { readProblem } from '@/shared/api/problem'

const MAX_RETRIES = 2
const STALE_MS = 30_000

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: 'always',
      refetchOnReconnect: true,
      staleTime: STALE_MS,
      retry: (failureCount, error) => !readProblem(error) && failureCount < MAX_RETRIES,
    },
    mutations: { networkMode: 'always' },
  },
})
