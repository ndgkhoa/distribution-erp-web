<script setup lang="ts">
import { useTitle } from '@vueuse/core'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import AppLayout from '@/app/app-layout.vue'

const { t } = useI18n()
const route = useRoute()
const title = computed(() => {
  const appName = t('app.name')
  return route.meta.title ? `${t(route.meta.title)} · ${appName}` : appName
})

useTitle(title)
</script>

<template>
  <RouterView v-if="route.meta.isPublic" />
  <AppLayout v-else>
    <RouterView />
  </AppLayout>
</template>
