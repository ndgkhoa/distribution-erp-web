<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import FinanceOverview from '@/features/dashboard/components/finance-overview.vue'
import WelcomeSummary from '@/features/dashboard/components/welcome-summary.vue'
import WorkList from '@/features/dashboard/components/work-list.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'

definePage({ meta: { title: 'dashboard.title' } })

const { t, d } = useI18n()
const { user, can } = useCurrentUser()
const today = new Date()
</script>

<template>
  <template v-if="user">
    <div class="grid gap-1">
      <h1 class="text-2xl font-semibold">{{ t('dashboard.greeting', { name: user.full_name }) }}</h1>
      <p class="text-sm text-muted-foreground">
        {{ d(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }}
      </p>
    </div>
    <FinanceOverview v-if="can('dashboard.finance')" />
    <WorkList />
    <div v-if="!can('dashboard.finance')" class="grid gap-4 md:grid-cols-2">
      <WelcomeSummary :user="user" />
    </div>
  </template>
</template>
