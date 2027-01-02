import type { UserRecord } from '#mock-api/identity/identity-records.ts'

type SampleUser = Omit<UserRecord, 'passwordHash' | 'isPasswordTemporary' | 'isLocked'>

export const SAMPLE_PASSWORD = 'demo-password-2027'

export const SAMPLE_USERS: readonly SampleUser[] = [
  {
    id: 'user-admin',
    email: 'admin@erp.example',
    fullName: 'Nguyễn Minh Anh',
    role: 'admin',
    warehouseIds: [],
  },
  {
    id: 'user-manager',
    email: 'manager@erp.example',
    fullName: 'Trần Quốc Bảo',
    role: 'manager',
    warehouseIds: [],
  },
  {
    id: 'user-manager-2',
    email: 'manager2@erp.example',
    fullName: 'Lê Thu Hà',
    role: 'manager',
    warehouseIds: [],
  },
  { id: 'user-buyer', email: 'buyer@erp.example', fullName: 'Phạm Gia Hân', role: 'buyer', warehouseIds: [] },
  {
    id: 'user-hcm',
    email: 'warehouse.hcm@erp.example',
    fullName: 'Võ Thành Long',
    role: 'warehouse',
    warehouseIds: ['wh-hcm'],
  },
  {
    id: 'user-hn',
    email: 'warehouse.hn@erp.example',
    fullName: 'Đỗ Văn Nam',
    role: 'warehouse',
    warehouseIds: ['wh-hn'],
  },
  {
    id: 'user-accountant',
    email: 'accountant@erp.example',
    fullName: 'Hoàng Thị Lan',
    role: 'accountant',
    warehouseIds: [],
  },
  { id: 'user-sales', email: 'sales@erp.example', fullName: 'Bùi Ngọc Mai', role: 'sales', warehouseIds: [] },
]
