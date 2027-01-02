import { afterEach, describe, expect, it } from 'vitest'

import { useLocalDate } from '@/shared/composables/use-local-date'
import type { Locale } from '@/shared/i18n/i18n'
import { i18n } from '@/shared/i18n/i18n'

const LOCALES: readonly Locale[] = ['vi', 'en']

afterEach(() => {
  i18n.global.locale.value = 'vi'
})

describe('useLocalDate', () => {
  it.each(LOCALES)('writes the day before the month in %s', (locale) => {
    i18n.global.locale.value = locale
    const { formatDate, formatDateTime } = useLocalDate()

    expect(formatDate('2027-01-02')).toBe('02/01/2027')
    expect(formatDateTime('2027-01-02T18:30:00Z')).toContain('03/01/2027')
    expect(formatDateTime('2027-01-02T18:30:00Z')).toContain('01:30')
  })
})
