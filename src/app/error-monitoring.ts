import { breadcrumbsIntegration, init } from '@sentry/vue'
import type { App } from 'vue'

const TALKATIVE_INTEGRATIONS = new Set(['Breadcrumbs', 'Console'])

export function startErrorMonitoring(app: App, dsn: string): void {
  init({
    app,
    dsn,
    attachProps: false,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    integrations: (defaults) => [
      ...defaults.filter(({ name }) => !TALKATIVE_INTEGRATIONS.has(name)),
      breadcrumbsIntegration({ dom: false }),
    ],
  })
}
