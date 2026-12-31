<script setup lang="ts">
import LimitForm from '@/features/settings/components/limit-form.vue'
import { useCompanySettings } from '@/features/settings/composables/use-company-settings'
import QueryState from '@/shared/components/query-state.vue'

const {
  settings: { data: settings, isPending, error, refetch },
} = useCompanySettings()
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <LimitForm v-if="settings" :settings="settings" />
  </QueryState>
</template>
