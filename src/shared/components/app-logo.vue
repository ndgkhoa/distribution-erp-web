<script setup lang="ts">
import { Boxes } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <span class="flex items-center gap-2.5 font-semibold">
    <span class="grid size-8 shrink-0 place-items-center rounded-md bg-sidebar-primary text-white">
      <Boxes aria-hidden="true" class="size-5" />
    </span>
    <span class="truncate group-data-[collapsible=icon]:hidden">{{ t('app.name') }}</span>
  </span>
</template>
