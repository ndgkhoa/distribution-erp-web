<script setup lang="ts">
import { Pencil } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import ProductActions from '@/features/catalog/components/product-actions.vue'
import ProductImage from '@/features/catalog/components/product-image.vue'
import ProductPrices from '@/features/catalog/components/product-prices.vue'
import { useProduct } from '@/features/catalog/composables/use-product'
import type { Product } from '@/shared/api/generated/types.gen'
import PageHeader from '@/shared/components/page-header.vue'
import QueryState from '@/shared/components/query-state.vue'
import StatusBadge from '@/shared/components/status-badge.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ productId: string }>()
defineSlots<{ default?: (props: { product: Product }) => unknown }>()

const { t, n } = useI18n()
const router = useRouter()
const { can } = useCurrentUser()
const { data: product, isPending, error, refetch } = useProduct(props.productId)
const facts = computed(() => {
  if (!product.value) return []
  const { sku, barcode, category, vat_category, reorder_point, base_unit } = product.value
  return [
    { label: t('products.sku'), text: sku },
    { label: t('products.barcode'), text: barcode ?? t('products.none') },
    { label: t('products.category'), text: category.name },
    { label: t('products.vatCategory'), text: vat_category.name },
    {
      label: t('products.reorderPoint'),
      text: t('products.quantity', {
        amount: n(reorder_point),
        unit: base_unit.name.toLocaleLowerCase('vi'),
      }),
    },
  ]
})
</script>

<template>
  <QueryState :is-loading="isPending" :error="error" @retry="refetch">
    <template v-if="product">
      <PageHeader :title="product.name">
        <div v-if="can('product.write')" class="flex items-center gap-2">
          <ProductActions is-in-header :product="product" @deleted="router.push('/products')" />
          <Button as-child>
            <RouterLink :to="`/products/${product.id}/edit`">
              <Pencil aria-hidden="true" />
              {{ t('products.edit') }}
            </RouterLink>
          </Button>
        </div>
      </PageHeader>
      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section class="flex flex-wrap gap-6 rounded-lg border bg-card p-4 md:p-6">
          <ProductImage :image="product.image" class="size-36 shrink-0" />
          <div class="grid min-w-56 flex-1 content-start gap-4">
            <StatusBadge
              class="justify-self-start"
              :tone="product.status === 'selling' ? 'success' : 'neutral'"
              :label="t(`products.statuses.${product.status}`)"
            />
            <dl class="grid gap-3 text-sm">
              <div v-for="fact in facts" :key="fact.label" class="grid grid-cols-[8rem_1fr] gap-2">
                <dt class="text-muted-foreground">{{ fact.label }}</dt>
                <dd class="font-medium">{{ fact.text }}</dd>
              </div>
            </dl>
          </div>
        </section>
        <ProductPrices :product="product" />
      </div>
      <slot :product="product" />
    </template>
  </QueryState>
</template>
