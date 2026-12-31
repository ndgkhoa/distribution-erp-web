<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import TextField from '@/shared/components/text-field.vue'

defineProps<{ label: string; suffix: string; error?: string | undefined; hint?: string }>()

const value = defineModel<number>({ required: true })

const GROUPED_DIGITS = /^\d{1,3}(?:[.,\s]\d{3})*$|^\d+$/

const { n } = useI18n()
const isFocused = ref(false)
const draft = ref('')

function format(amount: number): string {
  return Number.isNaN(amount) ? draft.value : n(amount)
}

function parse(text: string): void {
  draft.value = text
  value.value = GROUPED_DIGITS.test(text.trim()) ? Number(text.replaceAll(/\D/g, '')) : Number.NaN
}

async function showPlainDigits({ target }: FocusEvent): Promise<void> {
  isFocused.value = true
  if (!Number.isNaN(value.value)) draft.value = String(value.value)
  await nextTick()
  if (target instanceof HTMLInputElement) target.select()
}

function showGrouped(): void {
  isFocused.value = false
  draft.value = format(value.value)
}

watch(
  value,
  (amount) => {
    if (!isFocused.value) draft.value = format(amount)
  },
  { immediate: true },
)
</script>

<template>
  <TextField
    :model-value="draft"
    inputmode="numeric"
    autocomplete="off"
    :label="label"
    :error="error"
    :hint="hint"
    @update:model-value="parse"
    @focusin="showPlainDigits"
    @focusout="showGrouped"
  >
    <span
      aria-hidden="true"
      class="absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
    >
      {{ suffix }}
    </span>
  </TextField>
</template>
