<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import FormButtons from '@/shared/components/form-buttons.vue'
import FormDialog from '@/shared/components/form-dialog.vue'
import TextField from '@/shared/components/text-field.vue'

defineProps<{ title: string; description: string; confirmLabel: string; isSaving: boolean }>()
const emit = defineEmits<{ confirm: [reason: string]; close: [] }>()

const { t } = useI18n()
const reason = ref('')
const error = ref<string>()

function confirm(): void {
  const text = reason.value.trim()
  error.value = text ? undefined : t('validation.required')
  if (text) emit('confirm', text)
}
</script>

<template>
  <FormDialog :title="title" :description="description" @close="$emit('close')">
    <form class="grid gap-5" novalidate @submit.prevent="confirm">
      <TextField v-model="reason" autocomplete="off" :label="t('reason')" :error="error" />
      <FormButtons :submit-label="confirmLabel" :is-saving="isSaving" @cancel="$emit('close')" />
    </form>
  </FormDialog>
</template>
