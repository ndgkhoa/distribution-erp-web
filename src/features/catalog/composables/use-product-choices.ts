import { useQuery } from '@tanstack/vue-query'
import type { ComputedRef } from 'vue'
import { computed } from 'vue'

import {
  listCategoriesOptions,
  listUnitsOptions,
  listVatCategoriesOptions,
} from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { ReferenceRecord, VatCategory } from '@/shared/api/generated/types.gen'

export interface ProductChoices {
  readonly categories: ReferenceRecord[]
  readonly units: ReferenceRecord[]
  readonly vatCategories: VatCategory[]
}

interface ProductChoicesQuery {
  readonly choices: ComputedRef<ProductChoices | undefined>
  readonly error: ComputedRef<unknown>
  readonly reload: () => Promise<unknown>
}

export function useProductChoices(): ProductChoicesQuery {
  const categories = useQuery(listCategoriesOptions())
  const units = useQuery(listUnitsOptions())
  const vatCategories = useQuery(listVatCategoriesOptions())
  const queries = [categories, units, vatCategories]

  const choices = computed(() => {
    if (!categories.data.value || !units.data.value || !vatCategories.data.value) return undefined
    return {
      categories: categories.data.value,
      units: units.data.value,
      vatCategories: vatCategories.data.value,
    }
  })
  const error = computed(() => queries.find((query) => query.error.value)?.error.value)

  return { choices, error, reload: () => Promise.all(queries.map((query) => query.refetch())) }
}
