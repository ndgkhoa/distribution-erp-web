import { useI18n } from 'vue-i18n'
import { z } from 'zod'

import { readProblem } from '@/shared/api/problem'

const zIssue = z
  .object({
    code: z.string(),
    message: z.string().default(''),
    minimum: z.number().default(0),
    origin: z.string().default(''),
  })
  .catch({ code: 'invalid', message: '', minimum: 0, origin: '' })

interface FieldErrors {
  readonly toFieldError: (errors: readonly unknown[]) => string | undefined
  readonly toApiFieldError: (error: unknown, field: string) => string | undefined
  readonly hasFieldErrors: (error: unknown) => boolean
}

export function useFieldError(): FieldErrors {
  const i18n = useI18n()

  function translate(code: string, minimum = 0): string {
    const key = `validation.${code}`
    return i18n.te(key) ? i18n.t(key, { minimum }) : i18n.t('validation.invalid')
  }

  function toFieldError(errors: readonly unknown[]): string | undefined {
    if (errors.length === 0) return undefined
    const { code, message, minimum, origin } = zIssue.parse(errors[0])
    if (code === 'too_small' && origin === 'number') return translate('number_too_small', minimum)
    if (code === 'too_small' && minimum === 1) return i18n.t('validation.required')
    return translate(code === 'custom' ? message : code, minimum)
  }

  function toApiFieldError(error: unknown, field: string): string | undefined {
    const fieldError = readProblem(error)?.errors?.find((candidate) => candidate.field === field)
    return fieldError && translate(fieldError.code)
  }

  function hasFieldErrors(error: unknown): boolean {
    return Boolean(readProblem(error)?.errors?.length)
  }

  return { toFieldError, toApiFieldError, hasFieldErrors }
}
