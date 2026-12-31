<script setup lang="ts">
import { Eye, EyeOff } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import TextField from '@/shared/components/text-field.vue'

defineProps<{
  label: string
  autocomplete: 'current-password' | 'new-password'
  error?: string | undefined
  hint?: string
}>()
const value = defineModel<string>({ required: true })
defineEmits<{ blur: [] }>()

const { t } = useI18n()
const isVisible = ref(false)
</script>

<template>
  <TextField
    v-model="value"
    :label="label"
    :type="isVisible ? 'text' : 'password'"
    :autocomplete="autocomplete"
    :error="error"
    :hint="hint"
    @blur="$emit('blur')"
  >
    <button
      type="button"
      class="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      :aria-label="t(isVisible ? 'signIn.hidePassword' : 'signIn.showPassword')"
      @click="isVisible = !isVisible"
    >
      <component :is="isVisible ? EyeOff : Eye" aria-hidden="true" class="size-4" />
    </button>
  </TextField>
</template>
