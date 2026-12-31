<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import DeliveryStatus from '@/features/sales/components/delivery-status.vue'
import { useDeliveryList } from '@/features/sales/composables/use-delivery-list'
import DocumentLink from '@/shared/components/document-link.vue'
import { useLocalDate } from '@/shared/composables/use-local-date'

const props = defineProps<{ orderId: string }>()

const MOST_DELIVERYS = 100

const { t } = useI18n()
const { formatDateTime } = useLocalDate()
const { deliveryPage } = useDeliveryList({ order_id: props.orderId, page_size: MOST_DELIVERYS })
const deliveries = computed(() => deliveryPage.value?.items ?? [])
</script>

<template>
  <section v-if="deliveries.length > 0" class="overflow-hidden rounded-lg border bg-card">
    <h2 class="border-b bg-muted/50 px-4 py-3 text-base font-semibold">{{ t('menu.items.deliveries') }}</h2>
    <ul class="divide-y text-sm">
      <li
        v-for="delivery in deliveries"
        :key="delivery.id"
        class="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"
      >
        <DocumentLink :to="`/deliveries/${delivery.id}`" :number="delivery.number" />
        <DeliveryStatus :status="delivery.status" />
        <span class="ml-auto text-muted-foreground tabular-nums">
          {{ formatDateTime(delivery.posted_at ?? delivery.created_at) }}
        </span>
      </li>
    </ul>
  </section>
</template>
