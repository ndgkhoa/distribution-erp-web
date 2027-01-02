<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { isAmount, toQuantity } from '@/shared/lib/quantity-text'
import { Input } from '@/shared/ui/input'

const props = defineProps<{ label: string; isInvalid: boolean; isDecimal?: boolean }>()
const text = defineModel<string>({ required: true })

const { n } = useI18n()
const inputMode = computed(() => (props.isDecimal ? 'decimal' : 'numeric'))

const isFocused = ref(false)
const shown = computed(() => {
  const isPlain = isFocused.value || props.isDecimal || !isAmount(text.value)
  return isPlain ? text.value : n(toQuantity(text.value))
})

async function showPlainDigits({ target }: FocusEvent): Promise<void> {
  isFocused.value = true
  await nextTick()
  if (target instanceof HTMLInputElement) target.select()
}
</script>

<template>
  <Input
    :model-value="shown"
    class="ml-auto block text-right tabular-nums"
    autocomplete="off"
    :inputmode="inputMode"
    :aria-label="label"
    :aria-invalid="isInvalid"
    @update:model-value="text = String($event)"
    @focus="showPlainDigits"
    @blur="isFocused = false"
  />
</template>
