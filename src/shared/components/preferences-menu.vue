<script setup lang="ts">
import { Languages, Monitor, Moon, Sun } from '@lucide/vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'

import { THEMES, usePreferencesStore } from '@/shared/composables/use-preferences-store'
import { LOCALE_NAMES } from '@/shared/i18n/i18n'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

const THEME_ICONS = { light: Sun, dark: Moon, auto: Monitor }

const { t } = useI18n()
const { theme, locale } = storeToRefs(usePreferencesStore())
</script>

<template>
  <div class="flex items-center gap-1">
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button variant="ghost" size="icon" type="button" :aria-label="t('preferences.language')">
          <Languages aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup v-model="locale">
          <DropdownMenuRadioItem v-for="(name, code) in LOCALE_NAMES" :key="code" :value="code">
            {{ name }}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button variant="ghost" size="icon" type="button" :aria-label="t('preferences.theme')">
          <component :is="THEME_ICONS[theme]" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup v-model="theme">
          <DropdownMenuRadioItem v-for="option in THEMES" :key="option" :value="option">
            <component :is="THEME_ICONS[option]" aria-hidden="true" />
            {{ t(`preferences.themes.${option}`) }}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</template>
