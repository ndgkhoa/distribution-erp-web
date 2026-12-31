<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import ProductList from '@/features/catalog/components/product-list.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'menu.items.products', permission: 'product.read' } })

const { t } = useI18n()
const { can } = useCurrentUser()
</script>

<template>
  <PageHeader :title="t('menu.items.products')">
    <Button v-if="can('product.write')" as-child>
      <RouterLink to="/products/new">
        <Plus aria-hidden="true" />
        {{ t('products.create') }}
      </RouterLink>
    </Button>
  </PageHeader>
  <ProductList />
</template>
