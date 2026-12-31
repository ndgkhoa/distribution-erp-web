import { refreshSession } from '@/shared/api/generated/sdk.gen'

const REFRESH_LOCK = 'refresh-session'

let accessToken: string | undefined
let renewal: Promise<boolean> | undefined

export function getAccessToken(): string | undefined {
  return accessToken
}

export function setAccessToken(token: string | undefined): void {
  accessToken = token
}

export async function renewAccessToken(onSessionExpired: () => void): Promise<boolean> {
  renewal ??= navigator.locks
    .request(REFRESH_LOCK, () => requestNewToken(onSessionExpired))
    .finally(() => {
      renewal = undefined
    })
  return renewal
}

async function requestNewToken(onSessionExpired: () => void): Promise<boolean> {
  const { data, response } = await refreshSession()
  if (data) {
    accessToken = data.access_token
    return true
  }
  if (response?.status === 401 && accessToken) {
    accessToken = undefined
    onSessionExpired()
  }
  return false
}
