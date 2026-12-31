import { useColorMode, useLocalStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { watchEffect } from 'vue'

import type { Locale } from '@/shared/i18n/i18n'
import { i18n } from '@/shared/i18n/i18n'

export const THEMES = ['light', 'dark', 'auto'] as const

export const usePreferencesStore = defineStore('preferences', () => {
  const { store: theme } = useColorMode({ storageKey: 'theme' })
  const locale = useLocalStorage<Locale>('locale', 'vi')

  watchEffect(() => {
    i18n.global.locale.value = locale.value
    document.documentElement.lang = locale.value
  })

  return { theme, locale }
})
