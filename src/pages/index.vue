<script setup lang="ts">
import { Activity } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import WelcomeSummary from '@/features/dashboard/components/welcome-summary.vue'
import ApiStatus from '@/features/system/components/api-status.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Card, CardContent, CardHeader } from '@/shared/ui/card'

definePage({ meta: { title: 'dashboard.title' } })

const { t, d } = useI18n()
const { user } = useCurrentUser()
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
    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <WelcomeSummary :user="user" />
      <Card class="gap-3 py-5 shadow-none">
        <CardHeader class="flex items-center gap-2 text-sm text-muted-foreground">
          <Activity aria-hidden="true" class="size-4" />
          <h2>{{ t('dashboard.system') }}</h2>
        </CardHeader>
        <CardContent><ApiStatus /></CardContent>
      </Card>
    </div>
  </template>
</template>
