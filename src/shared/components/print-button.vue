<script setup lang="ts">
import { Printer } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'
import { nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Company } from '@/shared/composables/use-company'
import { useCompany } from '@/shared/composables/use-company'
import { Button } from '@/shared/ui/button'

defineSlots<{ default: (scope: { company: Company }) => unknown }>()

const { t } = useI18n()
const company = useCompany()
const isPrinting = ref(false)

async function print(): Promise<void> {
  isPrinting.value = true
  await nextTick()
  window.print()
}

useEventListener(window, 'afterprint', () => {
  isPrinting.value = false
})
</script>

<template>
  <Button variant="outline" type="button" :disabled="!company" @click="print">
    <Printer aria-hidden="true" />
    {{ t('print') }}
  </Button>
  <Teleport v-if="isPrinting && company" to="body">
    <article class="print-sheet" lang="vi"><slot :company="company" /></article>
  </Teleport>
</template>
