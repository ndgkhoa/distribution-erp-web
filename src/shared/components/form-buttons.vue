<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/ui/button'

defineProps<{ submitLabel: string; isSaving: boolean }>()
defineEmits<{ cancel: [] }>()

const { t } = useI18n()
</script>

<template>
  <div class="flex justify-end gap-2">
    <Button variant="outline" type="button" @click="$emit('cancel')">{{ t('cancel') }}</Button>
    <Button type="submit" :disabled="isSaving">
      <LoaderCircle v-if="isSaving" aria-hidden="true" class="animate-spin" />
      {{ submitLabel }}
    </Button>
  </div>
</template>
