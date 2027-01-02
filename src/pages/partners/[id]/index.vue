<script setup lang="ts">
import { useRoute } from 'vue-router'

import PartnerDetails from '@/features/partners/components/partner-details.vue'
import CustomerDebts from '@/features/receivables/components/customer-debts.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'

definePage({ meta: { title: 'partners.details', permission: ['partner.customer', 'partner.supplier'] } })

const route = useRoute('/partners/[id]/')
const { can } = useCurrentUser()
</script>

<template>
  <PartnerDetails :key="route.params.id" v-slot="{ partner }" :partner-id="route.params.id">
    <CustomerDebts
      v-if="partner.roles.includes('customer') && can('receivable.read')"
      :customer-id="partner.id"
    />
  </PartnerDetails>
</template>
