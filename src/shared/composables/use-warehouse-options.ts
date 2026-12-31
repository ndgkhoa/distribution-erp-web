import { useQuery } from '@tanstack/vue-query'
import type { ComputedRef } from 'vue'
import { computed } from 'vue'

import { listWarehousesOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import { useCurrentUser } from '@/shared/composables/use-current-user'

interface WarehouseOption {
  readonly value: string
  readonly label: string
}

interface WarehouseOptions {
  readonly warehouseOptions: ComputedRef<WarehouseOption[]>
  readonly allWarehouseOptions: ComputedRef<WarehouseOption[]>
}

export function useWarehouseOptions(): WarehouseOptions {
  const { user } = useCurrentUser()
  const { data: warehouses } = useQuery(listWarehousesOptions())
  const allWarehouseOptions = computed(() =>
    (warehouses.value ?? []).filter(({ is_active }) => is_active).map(toOption),
  )
  const warehouseOptions = computed(() => {
    const own = user.value?.warehouses ?? []
    return own.length > 0 ? own.map(toOption) : allWarehouseOptions.value
  })

  return { warehouseOptions, allWarehouseOptions }
}

function toOption({ id, name }: { readonly id: string; readonly name: string }): WarehouseOption {
  return { value: id, label: name }
}
