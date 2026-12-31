<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import CreateProduct from '@/features/catalog/components/create-product.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'products.create', permission: 'product.write' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('products.create')" />
  <CreateProduct />
</template>
