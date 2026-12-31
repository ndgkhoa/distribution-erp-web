import type { CompanySettingsRecord } from '#mock-api/settings/company-settings-record.ts'
import { COMPANY_SETTINGS_ID } from '#mock-api/settings/company-settings-record.ts'
import type { ReferenceRecord } from '#mock-api/settings/reference-record.ts'
import type { VatCategoryRecord, VatRateRecord } from '#mock-api/settings/vat-record.ts'

const VAT_LAW_START = '2025-07-01'
const REDUCTION_END = '2026-12-31'
const REDUCTION_OVER = '2027-01-01'

export const SAMPLE_CATEGORIES: readonly ReferenceRecord[] = [
  { id: 'category-drinks', name: 'Đồ uống', isActive: true },
  { id: 'category-food', name: 'Thực phẩm khô', isActive: true },
  { id: 'category-spices', name: 'Gia vị', isActive: true },
  { id: 'category-dairy', name: 'Sữa', isActive: true },
  { id: 'category-household', name: 'Đồ dùng gia đình', isActive: true },
  { id: 'category-personal-care', name: 'Chăm sóc cá nhân', isActive: true },
]

export const SAMPLE_UNITS: readonly ReferenceRecord[] = [
  { id: 'unit-bottle', name: 'Chai', isActive: true },
  { id: 'unit-can', name: 'Lon', isActive: true },
  { id: 'unit-pack', name: 'Lốc', isActive: true },
  { id: 'unit-packet', name: 'Gói', isActive: true },
  { id: 'unit-box', name: 'Hộp', isActive: true },
  { id: 'unit-carton', name: 'Thùng', isActive: true },
  { id: 'unit-piece', name: 'Cái', isActive: true },
]

export const SAMPLE_VAT_CATEGORIES: readonly VatCategoryRecord[] = [
  { id: 'vat-1-standard', name: 'Thuế suất phổ thông' },
  { id: 'vat-2-standard-not-reduced', name: 'Thuế suất phổ thông, không thuộc diện giảm' },
  { id: 'vat-3-essential', name: 'Hàng thiết yếu' },
  { id: 'vat-4-export', name: 'Hàng xuất khẩu' },
]

export const SAMPLE_VAT_RATES: readonly VatRateRecord[] = [
  {
    id: 'rate-standard-2027',
    categoryId: 'vat-1-standard',
    percent: 10,
    validFrom: REDUCTION_OVER,
    validTo: null,
  },
  {
    id: 'rate-standard-reduced',
    categoryId: 'vat-1-standard',
    percent: 8,
    validFrom: VAT_LAW_START,
    validTo: REDUCTION_END,
  },
  {
    id: 'rate-not-reduced',
    categoryId: 'vat-2-standard-not-reduced',
    percent: 10,
    validFrom: VAT_LAW_START,
    validTo: null,
  },
  {
    id: 'rate-essential',
    categoryId: 'vat-3-essential',
    percent: 5,
    validFrom: VAT_LAW_START,
    validTo: null,
  },
  { id: 'rate-export', categoryId: 'vat-4-export', percent: 0, validFrom: VAT_LAW_START, validTo: null },
]

export const SAMPLE_COMPANY_SETTINGS: CompanySettingsRecord = {
  id: COMPANY_SETTINGS_ID,
  name: 'Công ty TNHH Phân phối Mẫu',
  address: '12 Đường số 7, Phường Bình Tân, TP. Hồ Chí Minh',
  taxCode: '0319001287',
  approvalThreshold: 0,
  discountLimitPercent: 10,
}
