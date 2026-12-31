import { getAccessToken } from '@/shared/api/access-token'
import { createAuthorizedFetch } from '@/shared/api/authorized-fetch'
import { client } from '@/shared/api/generated/client.gen'

export function configureApiClient(onSessionExpired: () => void): void {
  client.setConfig({
    baseUrl: window.location.origin,
    auth: ({ scheme }) => (scheme === 'bearer' ? getAccessToken() : undefined),
    fetch: createAuthorizedFetch(onSessionExpired),
  })
}
