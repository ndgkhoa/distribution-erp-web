<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'
import { computed, useId } from 'vue'

import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

const props = defineProps<{
  label: string
  type?: 'text' | 'email' | 'password'
  autocomplete?: string
  error?: string | undefined
  hint?: string
}>()
const value = defineModel<string>({ required: true })
defineEmits<{ blur: [] }>()
const slots = defineSlots<{ default?: () => unknown }>()

const id = useId()
const noteId = computed(() => (props.error || props.hint ? `${id}-note` : undefined))
</script>

<template>
  <div class="grid gap-2">
    <Label :for="id">{{ label }}</Label>
    <div class="relative">
      <Input
        :id="id"
        v-model="value"
        class="h-10 bg-card"
        :class="slots.default && 'pr-10'"
        :type="type ?? 'text'"
        :autocomplete="autocomplete"
        :aria-invalid="Boolean(error)"
        :aria-describedby="noteId"
        @blur="$emit('blur')"
      />
      <slot />
    </div>
    <p v-if="error" :id="noteId" class="flex items-center gap-1.5 text-sm text-destructive">
      <CircleAlert aria-hidden="true" class="size-4 shrink-0" />
      {{ error }}
    </p>
    <p v-else-if="hint" :id="noteId" class="text-sm text-muted-foreground">{{ hint }}</p>
  </div>
</template>
