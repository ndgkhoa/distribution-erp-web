<script setup lang="ts">
import { computed, useId } from 'vue'

import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

const props = defineProps<{
  label: string
  type?: 'text' | 'email' | 'password'
  autocomplete?: string
  error?: string | undefined
}>()
const value = defineModel<string>({ required: true })
defineEmits<{ blur: [] }>()

const id = useId()
const errorId = computed(() => (props.error ? `${id}-error` : undefined))
</script>

<template>
  <div class="grid gap-2">
    <Label :for="id">{{ label }}</Label>
    <Input
      :id="id"
      v-model="value"
      :type="type ?? 'text'"
      :autocomplete="autocomplete"
      :aria-invalid="Boolean(error)"
      :aria-describedby="errorId"
      @blur="$emit('blur')"
    />
    <p v-if="error" :id="errorId" class="text-sm text-destructive">{{ error }}</p>
  </div>
</template>
