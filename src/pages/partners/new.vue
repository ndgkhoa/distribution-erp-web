<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import CreatePartner from '@/features/partners/components/create-partner.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'partners.create', permission: ['partner.customer', 'partner.supplier'] } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('partners.create')" />
  <CreatePartner />
</template>
