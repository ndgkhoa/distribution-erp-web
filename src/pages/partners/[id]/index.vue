<script setup lang="ts">
import { useRoute } from 'vue-router'

import PartnerDetails from '@/features/partners/components/partner-details.vue'

definePage({ meta: { title: 'partners.details', permission: ['partner.customer', 'partner.supplier'] } })

const route = useRoute('/partners/[id]/')
</script>

<template>
  <PartnerDetails :key="route.params.id" :partner-id="route.params.id" />
</template>
