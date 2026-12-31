<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import { useSampleData } from '@/shared/composables/use-sample-data'

const isOpen = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const { reset } = useSampleData()

async function resetAndSignIn(): Promise<void> {
  await reset?.()
  window.location.assign('/login')
}
</script>

<template>
  <ConfirmDialog
    v-model:open="isOpen"
    is-destructive
    :title="t('sampleData.title')"
    :description="t('sampleData.description')"
    :confirm-label="t('sampleData.reset')"
    @confirm="resetAndSignIn"
  />
</template>
