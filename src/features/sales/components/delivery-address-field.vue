<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { getPartnerOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import TextField from '@/shared/components/text-field.vue'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ customerId: string | undefined; error?: string | undefined }>()
const address = defineModel<string>({ required: true })

const { t } = useI18n()
const { data: customer } = useQuery(
  computed(() => ({
    ...getPartnerOptions({ path: { id: props.customerId ?? '' } }),
    enabled: props.customerId !== undefined,
  })),
)
const others = computed(() => {
  if (!customer.value) return []
  const { delivery_addresses, billing_address } = customer.value
  return [...delivery_addresses, { name: t('sales.billingAddress'), address: billing_address }].filter(
    (known) => known.address !== address.value,
  )
})
</script>

<template>
  <div class="grid content-start gap-2">
    <TextField v-model="address" autocomplete="off" :label="t('sales.deliveryAddress')" :error="error" />
    <div v-if="others.length > 0" class="flex flex-wrap gap-2">
      <Button
        v-for="known in others"
        :key="known.name"
        variant="outline"
        size="sm"
        type="button"
        :title="known.address"
        @click="address = known.address"
      >
        {{ known.name }}
      </Button>
    </div>
  </div>
</template>
