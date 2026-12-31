import { useI18n } from 'vue-i18n'
import { z } from 'zod'

const zIssue = z
  .object({ code: z.string(), message: z.string().default(''), minimum: z.number().default(0) })
  .catch({ code: 'invalid', message: '', minimum: 0 })

export function useFieldError(): { toFieldError: (errors: readonly unknown[]) => string | undefined } {
  const i18n = useI18n()

  function toFieldError(errors: readonly unknown[]): string | undefined {
    if (errors.length === 0) return undefined
    const { code, message, minimum } = zIssue.parse(errors[0])
    if (code === 'too_small' && minimum === 1) return i18n.t('validation.required')
    const key = `validation.${code === 'custom' ? message : code}`
    return i18n.te(key) ? i18n.t(key, { minimum }) : i18n.t('validation.invalid')
  }

  return { toFieldError }
}
