<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import ReceivableList from '@/features/receivables/components/receivable-list.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'menu.items.receivables', permission: 'payment.read' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('menu.items.receivables')" />
  <ReceivableList />
</template>
