import { createI18n } from 'vue-i18n'

import { en } from '@/shared/i18n/locales/en'
import type { Messages } from '@/shared/i18n/locales/vi'
import { vi } from '@/shared/i18n/locales/vi'

declare module 'vue-i18n' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface DefineLocaleMessage extends Messages {}
}

export const i18n = createI18n({ legacy: false, locale: 'vi', fallbackLocale: 'en', messages: { vi, en } })

export const LOCALE_NAMES = { vi: 'Tiếng Việt', en: 'English' } as const

export type Locale = keyof typeof LOCALE_NAMES
