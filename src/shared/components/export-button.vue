<script setup lang="ts">
import { Download, LoaderCircle } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'
import { toLocalDate } from '#kernel/local-date.ts'

const props = defineProps<{ name: string; load: () => Promise<Blob> }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const isExporting = ref(false)

async function download(): Promise<void> {
  isExporting.value = true
  try {
    save(await props.load())
  } catch (error) {
    toast.error(toMessage(error))
  } finally {
    isExporting.value = false
  }
}

function save(file: Blob): void {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = `${props.name} ${toLocalDate(new Date())}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}
</script>

<template>
  <Button variant="outline" type="button" class="bg-card" :disabled="isExporting" @click="download">
    <component
      :is="isExporting ? LoaderCircle : Download"
      aria-hidden="true"
      :class="isExporting && 'animate-spin'"
    />
    {{ t('list.export') }}
  </Button>
</template>
