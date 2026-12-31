import { useQuery } from '@tanstack/vue-query'
import type { ComputedRef } from 'vue'
import { computed } from 'vue'

import { getSettingsOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'

export interface Company {
  readonly name: string
  readonly address: string
  readonly taxCode: string
}

export function useCompany(): ComputedRef<Company | undefined> {
  const { data } = useQuery(getSettingsOptions())
  return computed(
    () =>
      data.value && {
        name: data.value.company_name,
        address: data.value.company_address,
        taxCode: data.value.company_tax_code,
      },
  )
}
