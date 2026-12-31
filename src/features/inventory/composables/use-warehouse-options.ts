import { useQuery } from '@tanstack/vue-query'
import type { ComputedRef } from 'vue'
import { computed } from 'vue'

import { listWarehousesOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { useCurrentUser } from '@/shared/composables/use-current-user'

interface WarehouseOption {
  readonly value: string
  readonly label: string
}

export function useWarehouseOptions(): { warehouseOptions: ComputedRef<WarehouseOption[]> } {
  const { user } = useCurrentUser()
  const { data: warehouses } = useQuery(listWarehousesOptions())
  const warehouseOptions = computed(() => {
    const own = user.value?.warehouses ?? []
    const visible = own.length > 0 ? own : (warehouses.value ?? []).filter(({ is_active }) => is_active)
    return visible.map(({ id, name }) => ({ value: id, label: name }))
  })

  return { warehouseOptions }
}
