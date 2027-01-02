<script setup lang="ts">
import { Pencil } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import PartnerActions from '@/features/partners/components/partner-actions.vue'
import { usePartner } from '@/features/partners/composables/use-partner'
import { usePaymentTerms } from '@/features/partners/composables/use-payment-terms'
import type { Partner } from '@/shared/api/generated/types.gen'
import PageHeader from '@/shared/components/page-header.vue'
import QueryState from '@/shared/components/query-state.vue'
import StatusBadge from '@/shared/components/status-badge.vue'
import { useMoney } from '@/shared/composables/use-money'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ partnerId: string }>()
defineSlots<{ default?: (scope: { partner: Partner }) => unknown }>()

const { t } = useI18n()
const router = useRouter()
const { formatPaymentTerms } = usePaymentTerms()
const { formatMoney } = useMoney()
const { data: partner, isPending, error, refetch } = usePartner(props.partnerId)
const facts = computed(() => {
  if (!partner.value) return []
  const { kind, roles, tax_code, phone, email, billing_address, payment_terms_days, credit_limit } =
    partner.value
  return [
    { label: t('partners.kind'), text: t(`partners.kinds.${kind}`) },
    { label: t('partners.role'), text: roles.map((role) => t(`partners.roles.${role}`)).join(', ') },
    { label: t('partners.taxCode'), text: tax_code ?? t('partners.none') },
    { label: t('partners.phone'), text: phone ?? t('partners.none') },
    { label: t('partners.email'), text: email ?? t('partners.none') },
    { label: t('partners.billingAddress'), text: billing_address },
    { label: t('partners.paymentTerms'), text: formatPaymentTerms(payment_terms_days) },
    ...(roles.includes('customer')
      ? [
          {
            label: t('partners.creditLimit'),
            text: credit_limit === null ? t('partners.unlimited') : formatMoney(credit_limit),
          },
        ]
      : []),
  ]
})
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <template v-if="partner">
      <PageHeader :title="partner.name">
        <div v-if="partner.is_editable" class="flex items-center gap-2">
          <PartnerActions is-in-header :partner="partner" @deleted="router.push('/partners')" />
          <Button as-child>
            <RouterLink :to="`/partners/${partner.id}/edit`">
              <Pencil aria-hidden="true" />
              {{ t('partners.edit') }}
            </RouterLink>
          </Button>
        </div>
      </PageHeader>
      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section class="grid gap-4 rounded-lg border bg-card p-4 md:p-6">
          <StatusBadge
            class="justify-self-start"
            :tone="partner.status === 'active' ? 'success' : 'neutral'"
            :label="t(`partners.statuses.${partner.status}`)"
          />
          <dl class="grid gap-3 text-sm">
            <div v-for="fact in facts" :key="fact.label" class="grid grid-cols-[8rem_1fr] gap-2">
              <dt class="text-muted-foreground">{{ fact.label }}</dt>
              <dd class="font-medium wrap-anywhere">{{ fact.text }}</dd>
            </div>
          </dl>
        </section>
        <section v-if="partner.roles.includes('customer')" class="rounded-lg border bg-card">
          <h2 class="border-b bg-muted/50 px-4 py-3 text-base font-semibold">
            {{ t('partners.deliveryAddresses') }}
          </h2>
          <ul v-if="partner.delivery_addresses.length > 0" class="divide-y text-sm">
            <li v-for="place in partner.delivery_addresses" :key="place.name" class="grid gap-1 px-4 py-3">
              <span class="font-medium">{{ place.name }}</span>
              <span class="text-muted-foreground">{{ place.address }}</span>
            </li>
          </ul>
          <p v-else class="px-4 py-3 text-sm text-muted-foreground">{{ t('partners.noDeliveryAddress') }}</p>
        </section>
      </div>
      <slot :partner="partner" />
    </template>
  </QueryState>
</template>
