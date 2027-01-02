import type { Router } from 'vue-router'
import { START_LOCATION } from 'vue-router'
import { toast } from 'vue-sonner'

import { i18n } from '@/shared/i18n/i18n'

export function recoverFromPageLoadFailure(router: Router): void {
  router.onError((_error, to, from) => {
    if (!navigator.onLine) toast.error(i18n.global.t('problems.offline'))
    else if (from !== START_LOCATION) window.location.assign(to.fullPath)
  })
}
