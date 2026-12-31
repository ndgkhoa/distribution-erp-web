import type { WarehouseRecord } from '#mock-api/settings/warehouse-record.ts'

export const SAMPLE_WAREHOUSES: readonly WarehouseRecord[] = [
  { id: 'wh-hcm', code: 'HCM', name: 'Kho Bình Tân', kind: 'storage' },
  { id: 'wh-hcm-quarantine', code: 'HCM-QC', name: 'Hàng lỗi Bình Tân', kind: 'quarantine' },
  { id: 'wh-hn', code: 'HN', name: 'Kho Long Biên', kind: 'storage' },
  { id: 'wh-hn-quarantine', code: 'HN-QC', name: 'Hàng lỗi Long Biên', kind: 'quarantine' },
  { id: 'wh-transit', code: 'TRANSIT', name: 'Hàng đang chuyển', kind: 'transit' },
]
