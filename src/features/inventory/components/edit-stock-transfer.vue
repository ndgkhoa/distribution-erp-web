<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import StockTransferForm from '@/features/inventory/components/stock-transfer-form.vue'
import { useStockTransfer } from '@/features/inventory/composables/use-stock-transfer'
import { useStockTransferChanges } from '@/features/inventory/composables/use-stock-transfer-changes'
import type { StockTransferRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'
import { useFirstLoaded } from '@/shared/composables/use-first-loaded'

const props = defineProps<{ transferId: string }>()

const { t } = useI18n()
const router = useRouter()
const { data, isFetching, error: transferError, refetch } = useStockTransfer(props.transferId)
const transfer = useFirstLoaded({ data, isFetching })
const {
  update: { mutateAsync: updateTransfer, isPending, error },
} = useStockTransferChanges(props.transferId)

async function save(version: number, request: StockTransferRequest): Promise<void> {
  const saved = await updateTransfer({ version, ...request }).catch(() => undefined)
  if (!saved) return
  toast.success(t('transfers.saved', { number: saved.number }))
  await showTransfer()
}

async function showTransfer(): Promise<void> {
  await router.push(`/stock/transfers/${props.transferId}`)
}
</script>

<template>
  <QueryState :is-loading="!transfer && !transferError" :error="transferError" @retry="refetch">
    <StockTransferForm
      v-if="transfer"
      :transfer="transfer"
      :is-saving="isPending"
      :error="error"
      @save="save(transfer.version, $event)"
      @cancel="showTransfer"
    />
  </QueryState>
</template>
