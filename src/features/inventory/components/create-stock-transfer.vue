<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import StockTransferForm from '@/features/inventory/components/stock-transfer-form.vue'
import { useStockTransferCreation } from '@/features/inventory/composables/use-stock-transfer-changes'
import type { StockTransferRequest } from '@/shared/api/generated/types.gen'

const { t } = useI18n()
const router = useRouter()
const { mutateAsync: createTransfer, isPending, error } = useStockTransferCreation()

async function save(request: StockTransferRequest): Promise<void> {
  const transfer = await createTransfer(request).catch(() => undefined)
  if (!transfer) return
  toast.success(t('transfers.saved', { number: transfer.number }))
  await router.push(`/stock/transfers/${transfer.id}`)
}
</script>

<template>
  <StockTransferForm
    :is-saving="isPending"
    :error="error"
    @save="save"
    @cancel="router.push('/stock/transfers')"
  />
</template>
