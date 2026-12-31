<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import ApiStatus from '@/features/system/components/api-status.vue'

const { t } = useI18n()
</script>

<template>
  <main class="mx-auto flex min-h-svh max-w-lg flex-col justify-center gap-2 p-6">
    <h1 class="text-2xl font-semibold">{{ t('app.name') }}</h1>
    <ApiStatus />
  </main>
</template>
