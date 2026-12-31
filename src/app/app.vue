<script setup lang="ts">
import { useTitle } from '@vueuse/core'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import AppLayout from '@/app/app-layout.vue'
import { usePreferencesStore } from '@/shared/composables/use-preferences-store'
import { Toaster } from '@/shared/ui/sonner'

const { t } = useI18n()
const route = useRoute()
const preferences = usePreferencesStore()
const title = computed(() => {
  const appName = t('app.name')
  return route.meta.title ? `${t(route.meta.title)} · ${appName}` : appName
})

useTitle(title)
</script>

<template>
  <RouterView v-if="route.meta.isPublic || route.meta.isBare" />
  <AppLayout v-else>
    <RouterView />
  </AppLayout>
  <Toaster
    :theme="preferences.theme === 'auto' ? 'system' : preferences.theme"
    :container-aria-label="t('notifications')"
    position="bottom-right"
  />
</template>
