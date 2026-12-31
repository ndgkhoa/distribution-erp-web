import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import type { ComputedRef, MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'

import {
  listPartnersOptions,
  listProductsOptions,
  listVatCategoriesOptions,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { Partner, PartnerRole, Product, VatCategory } from '@/shared/api/generated/types.gen'

const OPTION_COUNT = 20

export function usePartnerOptions(role: PartnerRole, text: MaybeRefOrGetter<string>): ComputedRef<Partner[]> {
  const { data } = useQuery(
    computed(() => ({
      ...listPartnersOptions({
        query: { q: toValue(text), role, status: 'active', page_size: OPTION_COUNT },
      }),
      placeholderData: keepPreviousData,
    })),
  )
  return computed(() => data.value?.items ?? [])
}

export function useProductOptions(text: MaybeRefOrGetter<string>): ComputedRef<Product[]> {
  const { data } = useQuery(
    computed(() => ({
      ...listProductsOptions({ query: { q: toValue(text), status: 'selling', page_size: OPTION_COUNT } }),
      placeholderData: keepPreviousData,
    })),
  )
  return computed(() => data.value?.items ?? [])
}

export function useVatRates(): ComputedRef<VatCategory[] | undefined> {
  const { data } = useQuery(listVatCategoriesOptions())
  return computed(() => data.value)
}
