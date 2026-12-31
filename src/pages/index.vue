<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import ApiStatus from '@/features/system/components/api-status.vue'

const { t } = useI18n()
</script>

<template>
  <h1 class="text-2xl font-semibold">{{ t('dashboard.title') }}</h1>
  <ApiStatus />
</template>
