<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import PrintLine from '@/shared/components/print-line.vue'
import type { Company } from '@/shared/composables/use-company'
import { toDayParts } from '@/shared/lib/print-format'

const props = defineProps<{
  company: Company
  place: string
  form: string
  title: string
  number: string
  date: string
  warning?: string | undefined
}>()

const { t } = useI18n()
const day = computed(() => toDayParts(props.date))
</script>

<template>
  <header class="flex justify-between gap-6">
    <div>
      <p class="font-semibold">{{ t('prints.unit', { name: company.name }) }}</p>
      <p>{{ place }}</p>
    </div>
    <div class="w-72 shrink-0 text-center">
      <p class="font-semibold">{{ form }}</p>
      <p class="italic">{{ t('prints.circular') }}</p>
    </div>
  </header>
  <div class="mt-6 grid grid-cols-[1fr_2fr_1fr]">
    <div class="col-start-2 text-center">
      <h1 class="text-xl font-bold">{{ title }}</h1>
      <p class="italic">{{ t('prints.day', { ...day }) }}</p>
      <p v-if="warning" class="font-bold uppercase">{{ warning }}</p>
    </div>
    <div>
      <p>{{ t('prints.number', { number }) }}</p>
      <PrintLine :label="t('prints.debit')" />
      <PrintLine :label="t('prints.credit')" />
    </div>
  </div>
</template>
