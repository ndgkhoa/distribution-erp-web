import { useQuery } from '@tanstack/vue-query'
import type { ComputedRef } from 'vue'
import { computed } from 'vue'

import { listCategoriesOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'

interface CategoryOption {
  readonly value: string
  readonly label: string
}

export function useCategoryOptions(): { categoryOptions: ComputedRef<CategoryOption[]> } {
  const { data: categories } = useQuery(listCategoriesOptions())
  const categoryOptions = computed(() =>
    (categories.value ?? []).map(({ id, name }) => ({ value: id, label: name })),
  )

  return { categoryOptions }
}
