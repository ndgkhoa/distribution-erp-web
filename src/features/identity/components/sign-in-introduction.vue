<script setup lang="ts">
import { ClipboardCheck, Truck, Warehouse } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import AppLogo from '@/shared/components/app-logo.vue'

const STEPS = [
  { key: 'purchasing', icon: ClipboardCheck },
  { key: 'inventory', icon: Warehouse },
  { key: 'sales', icon: Truck },
] as const

const { t } = useI18n()
</script>

<template>
  <aside
    :aria-label="t('app.name')"
    class="flex flex-col justify-between gap-12 bg-sidebar p-12 text-sidebar-foreground"
  >
    <AppLogo class="text-sidebar-accent-foreground" />
    <div class="grid max-w-md gap-10">
      <p class="text-3xl leading-snug font-semibold text-balance text-sidebar-accent-foreground">
        {{ t('signIn.tagline') }}
      </p>
      <ol class="grid">
        <li v-for="{ key, icon } in STEPS" :key="key" class="group/step flex gap-4">
          <div class="flex flex-col items-center">
            <span
              class="grid size-10 place-items-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground"
            >
              <component :is="icon" aria-hidden="true" class="size-5" />
            </span>
            <span class="w-px grow bg-sidebar-border group-last/step:hidden" />
          </div>
          <div class="pb-8">
            <p class="font-medium text-sidebar-accent-foreground">{{ t(`signIn.steps.${key}.title`) }}</p>
            <p class="text-sm leading-relaxed">{{ t(`signIn.steps.${key}.detail`) }}</p>
          </div>
        </li>
      </ol>
    </div>
    <span aria-hidden="true" />
  </aside>
</template>
