import { getAccessToken, renewAccessToken } from '@/shared/api/access-token'
import { createAuthorizedFetch } from '@/shared/api/authorized-fetch'
import { client } from '@/shared/api/generated/client.gen'

export function configureApiClient(onSessionExpired: () => void): void {
  client.setConfig({
    baseUrl: window.location.origin,
    auth: async ({ scheme }) => {
      if (scheme !== 'bearer') return undefined
      if (!getAccessToken()) await renewAccessToken(onSessionExpired)
      return getAccessToken()
    },
    fetch: createAuthorizedFetch(onSessionExpired),
  })
}
