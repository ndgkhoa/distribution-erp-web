import { useI18n } from 'vue-i18n'

import { readProblem } from '@/shared/api/problem'

export function useProblemMessage(): { toMessage: (error: unknown) => string } {
  const i18n = useI18n()

  function toMessage(error: unknown): string {
    const problem = readProblem(error)
    if (!problem) return i18n.t('problems.offline')
    const key = `problems.${problem.code}`
    return i18n.te(key) ? i18n.t(key) : i18n.t('problems.unexpected', { requestId: problem.request_id })
  }

  return { toMessage }
}
