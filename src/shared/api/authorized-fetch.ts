import { getAccessToken, renewAccessToken } from '@/shared/api/access-token'

const SESSION_PATH = '/v1/sessions'

export function createAuthorizedFetch(onSessionExpired: () => void): typeof fetch {
  return async (input, init) => {
    const request = new Request(input, init)
    const retry = request.clone()
    const response = await globalThis.fetch(request)
    if (response.status !== 401 || opensSession(request)) return response

    const isTokenStale = request.headers.get('Authorization') === toBearer(getAccessToken())
    if (isTokenStale && !(await renewAccessToken(onSessionExpired))) return response

    retry.headers.set('Authorization', toBearer(getAccessToken()) ?? '')
    return globalThis.fetch(retry)
  }
}

function opensSession(request: Request): boolean {
  const { pathname } = new URL(request.url)
  return request.method === 'POST' && pathname.startsWith(SESSION_PATH)
}

function toBearer(token: string | undefined): string | null {
  return token ? `Bearer ${token}` : null
}
