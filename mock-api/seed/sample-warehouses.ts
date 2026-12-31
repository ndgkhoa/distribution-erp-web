import type { WarehouseRecord } from '#mock-api/settings/warehouse-record.ts'

export const SAMPLE_WAREHOUSES: readonly WarehouseRecord[] = [
  {
    id: 'wh-hcm',
    code: 'HCM',
    name: 'Kho Bình Tân',
    kind: 'storage',
    quarantineId: 'wh-hcm-quarantine',
    isActive: true,
  },
  {
    id: 'wh-hcm-quarantine',
    code: 'HCM-QC',
    name: 'Hàng lỗi Kho Bình Tân',
    kind: 'quarantine',
    quarantineId: null,
    isActive: true,
  },
  {
    id: 'wh-hn',
    code: 'HN',
    name: 'Kho Long Biên',
    kind: 'storage',
    quarantineId: 'wh-hn-quarantine',
    isActive: true,
  },
  {
    id: 'wh-hn-quarantine',
    code: 'HN-QC',
    name: 'Hàng lỗi Kho Long Biên',
    kind: 'quarantine',
    quarantineId: null,
    isActive: true,
  },
  {
    id: 'wh-transit',
    code: 'TRANSIT',
    name: 'Hàng đang chuyển',
    kind: 'transit',
    quarantineId: null,
    isActive: true,
  },
]
