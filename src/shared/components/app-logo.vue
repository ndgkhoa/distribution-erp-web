<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <span class="flex items-center gap-2.5 font-semibold">
    <img src="/logo.svg" alt="" width="32" height="32" class="shrink-0" />
    <span class="truncate group-data-[collapsible=icon]:hidden">{{ t('app.name') }}</span>
  </span>
</template>
