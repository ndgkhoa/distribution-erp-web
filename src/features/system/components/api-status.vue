<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import { useApiStatus } from '@/features/system/composables/use-api-status'

const { t } = useI18n()
const { status } = useApiStatus()
</script>

<template>
  <p role="status" class="text-sm text-muted-foreground">{{ t(`apiStatus.${status}`) }}</p>
</template>
