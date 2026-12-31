<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import GoodsReceiptStatus from '@/features/purchasing/components/goods-receipt-status.vue'
import { useGoodsReceiptList } from '@/features/purchasing/composables/use-goods-receipt-list'
import DocumentLink from '@/shared/components/document-link.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'

const props = defineProps<{ orderId: string }>()

const MOST_RECEIPTS = 100

const { t } = useI18n()
const { formatDateTime } = useLocalDate()
const { receiptPage } = useGoodsReceiptList({ order_id: props.orderId, page_size: MOST_RECEIPTS })
const receipts = computed(() => receiptPage.value?.items ?? [])
</script>

<template>
  <section v-if="receipts.length > 0" class="overflow-hidden rounded-lg border bg-card">
    <h2 class="border-b bg-muted/50 px-4 py-3 text-base font-semibold">{{ t('menu.items.receipts') }}</h2>
    <ul class="divide-y text-sm">
      <li
        v-for="receipt in receipts"
        :key="receipt.id"
        class="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"
      >
        <DocumentLink :to="`/receipts/${receipt.id}`" :number="receipt.number" />
        <GoodsReceiptStatus :status="receipt.status" />
        <span class="ml-auto text-muted-foreground tabular-nums">
          {{ formatDateTime(receipt.posted_at ?? receipt.created_at) }}
        </span>
      </li>
    </ul>
  </section>
</template>
