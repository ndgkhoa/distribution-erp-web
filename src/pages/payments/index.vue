<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import PaymentList from '@/features/receivables/components/payment-list.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'menu.items.payments', permission: 'payment.read' } })

const { t } = useI18n()
const { can } = useCurrentUser()
</script>

<template>
  <PageHeader :title="t('menu.items.payments')">
    <Button v-if="can('payment.record')" as-child>
      <RouterLink to="/payments/new">
        <Plus aria-hidden="true" />
        {{ t('payments.create') }}
      </RouterLink>
    </Button>
  </PageHeader>
  <PaymentList />
</template>
