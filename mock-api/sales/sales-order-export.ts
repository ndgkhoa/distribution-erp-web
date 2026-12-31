import type { SalesOrderSummary } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

const STATUSES = {
  draft: 'Nháp',
  confirmed: 'Đã xác nhận',
  completed: 'Hoàn tất',
  closed: 'Đã đóng',
  cancelled: 'Đã hủy',
} as const
const DELIVERY_STATUSES = { none: 'Chưa giao', partial: 'Giao một phần', full: 'Đã giao đủ' } as const

export const SALES_ORDER_COLUMNS: readonly CsvColumn<SalesOrderSummary>[] = [
  { header: 'Số đơn', read: ({ number }) => number },
  { header: 'Ngày đặt', read: ({ ordered_on }) => ordered_on },
  { header: 'Trạng thái', read: ({ status }) => STATUSES[status] },
  { header: 'Giao hàng', read: ({ delivery_status }) => DELIVERY_STATUSES[delivery_status] },
  { header: 'Khách hàng', read: ({ customer }) => customer.name },
  { header: 'Kho xuất', read: ({ warehouse }) => warehouse.name },
  { header: 'Ngày hẹn giao', read: ({ expected_on }) => expected_on },
  { header: 'Tổng cộng gồm VAT', read: ({ total }) => total },
  { header: 'Người lập', read: ({ created_by }) => created_by.name },
]
