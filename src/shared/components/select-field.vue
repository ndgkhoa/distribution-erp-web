<script setup lang="ts" generic="Value extends string">
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'

import FieldError from '@/shared/components/field-error.vue'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

const props = defineProps<{
  label: string
  options: readonly { readonly value: Value; readonly label: string }[]
  error?: string | undefined
}>()
const selected = defineModel<Value>({ required: true })

const { t } = useI18n()
const id = useId()

function select(value: unknown): void {
  const option = props.options.find((candidate) => candidate.value === value)
  if (option) selected.value = option.value
}
</script>

<template>
  <div class="grid gap-2">
    <Label :for="id">{{ label }}</Label>
    <Select :model-value="selected" @update:model-value="select">
      <SelectTrigger
        :id="id"
        class="w-full bg-card data-[size=default]:h-10"
        :aria-invalid="Boolean(error)"
        :aria-describedby="error && `${id}-error`"
      >
        <SelectValue :placeholder="t('choose')" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-for="option in options" :key="option.value" :value="option.value">
          {{ option.label }}
        </SelectItem>
      </SelectContent>
    </Select>
    <FieldError v-if="error" :id="`${id}-error`" :message="error" />
  </div>
</template>
