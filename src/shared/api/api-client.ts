import { client } from '@/shared/api/generated/client.gen'

export function configureApiClient(): void {
  client.setConfig({ baseUrl: window.location.origin })
}
