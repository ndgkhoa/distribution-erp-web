<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import EditPartner from '@/features/partners/components/edit-partner.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'partners.edit', permission: ['partner.customer', 'partner.supplier'] } })

const { t } = useI18n()
const route = useRoute('/partners/[id]/edit')
</script>

<template>
  <PageHeader :title="t('partners.edit')" />
  <EditPartner :key="route.params.id" :partner-id="route.params.id" />
</template>
