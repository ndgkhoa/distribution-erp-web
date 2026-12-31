type WarehouseKind = 'storage' | 'quarantine' | 'transit'

export interface WarehouseRecord {
  readonly id: string
  readonly code: string
  readonly name: string
  readonly kind: WarehouseKind
  readonly quarantineId: string | null
  readonly isActive: boolean
}
