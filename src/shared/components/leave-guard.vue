<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { onBeforeRouteLeave } from 'vue-router'

import ConfirmDialog from '@/shared/components/confirm-dialog.vue'

const props = defineProps<{ hasUnsavedInput: boolean }>()

const { t } = useI18n()
const isAsking = ref(false)
let answer: ((isLeaving: boolean) => void) | undefined

function settle(isLeaving: boolean): void {
  isAsking.value = false
  answer?.(isLeaving)
  answer = undefined
}

function changeOpen(isOpen: boolean): void {
  if (!isOpen) settle(false)
}

onBeforeRouteLeave(async () => {
  await nextTick()
  if (!props.hasUnsavedInput) return true
  isAsking.value = true
  return new Promise<boolean>((resolve) => {
    answer = resolve
  })
})

useEventListener(window, 'beforeunload', (event) => {
  if (props.hasUnsavedInput) event.preventDefault()
})
</script>

<template>
  <ConfirmDialog
    :open="isAsking"
    is-destructive
    :title="t('leave.title')"
    :description="t('leave.description')"
    :confirm-label="t('leave.confirm')"
    @update:open="changeOpen"
    @confirm="settle(true)"
  />
</template>
