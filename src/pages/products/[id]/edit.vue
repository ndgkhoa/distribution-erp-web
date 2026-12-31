<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import EditProduct from '@/features/catalog/components/edit-product.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'products.edit', permission: 'product.write' } })

const { t } = useI18n()
const route = useRoute('/products/[id]/edit')
</script>

<template>
  <PageHeader :title="t('products.edit')" />
  <EditProduct :key="route.params.id" :product-id="route.params.id" />
</template>
