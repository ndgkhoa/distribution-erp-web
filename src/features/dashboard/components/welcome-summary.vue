<script setup lang="ts">
import { UserRound, Warehouse } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import type { Me } from '@/shared/api/generated/types.gen'
import { Badge } from '@/shared/ui/badge'
import { Card, CardContent, CardHeader } from '@/shared/ui/card'

defineProps<{ user: Me }>()

const { t } = useI18n()
</script>

<template>
  <Card class="gap-3 py-5 shadow-none">
    <CardHeader class="flex items-center gap-2 text-sm text-muted-foreground">
      <UserRound aria-hidden="true" class="size-4" />
      <h2>{{ t('dashboard.account') }}</h2>
    </CardHeader>
    <CardContent>
      <p class="font-medium">{{ t(`roles.${user.role}`) }}</p>
      <p class="text-sm text-muted-foreground">{{ user.email }}</p>
    </CardContent>
  </Card>
  <Card class="gap-3 py-5 shadow-none">
    <CardHeader class="flex items-center gap-2 text-sm text-muted-foreground">
      <Warehouse aria-hidden="true" class="size-4" />
      <h2>{{ t('dashboard.warehouses') }}</h2>
    </CardHeader>
    <CardContent>
      <ul class="grid gap-2">
        <li v-for="warehouse in user.warehouses" :key="warehouse.id" class="flex items-center gap-2 text-sm">
          <Badge variant="secondary" class="w-12">{{ warehouse.code }}</Badge>
          {{ warehouse.name }}
        </li>
      </ul>
    </CardContent>
  </Card>
</template>
