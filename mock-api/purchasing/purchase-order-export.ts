import type { PurchaseOrderSummary } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

const STATUSES = {
  draft: 'Nháp',
  pending_approval: 'Chờ duyệt',
  approved: 'Đã duyệt',
  completed: 'Hoàn tất',
  closed: 'Đã đóng',
  cancelled: 'Đã hủy',
} as const
const RECEIPT_STATUSES = { none: 'Chưa nhận', partial: 'Nhận một phần', full: 'Đã nhận đủ' } as const

export const PURCHASE_ORDER_COLUMNS: readonly CsvColumn<PurchaseOrderSummary>[] = [
  { header: 'Số đơn', read: ({ number }) => number },
  { header: 'Ngày đặt', read: ({ ordered_on }) => ordered_on },
  { header: 'Trạng thái', read: ({ status }) => STATUSES[status] },
  { header: 'Nhận hàng', read: ({ receipt_status }) => RECEIPT_STATUSES[receipt_status] },
  { header: 'Nhà cung cấp', read: ({ supplier }) => supplier.name },
  { header: 'Kho nhận', read: ({ warehouse }) => warehouse.name },
  { header: 'Ngày hẹn giao', read: ({ expected_on }) => expected_on },
  { header: 'Tổng cộng gồm VAT', read: ({ total }) => total },
  { header: 'Người lập', read: ({ created_by }) => created_by.name },
]
