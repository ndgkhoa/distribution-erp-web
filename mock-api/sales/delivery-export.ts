import { toLocalDateTime } from '#kernel/local-date.ts'
import type { DeliverySummary } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

const STATUSES = { draft: 'Nháp', posted: 'Đã ghi sổ', cancelled: 'Đã hủy' } as const

export const DELIVERY_COLUMNS: readonly CsvColumn<DeliverySummary>[] = [
  { header: 'Số phiếu', read: ({ number }) => number },
  { header: 'Trạng thái', read: ({ status }) => STATUSES[status] },
  { header: 'Đơn bán hàng', read: ({ order }) => order.name },
  { header: 'Khách hàng', read: ({ customer }) => customer.name },
  { header: 'Kho xuất', read: ({ warehouse }) => warehouse.name },
  { header: 'Người bán', read: ({ salesperson }) => salesperson.name },
  { header: 'Người nhận hàng', read: ({ recipient }) => recipient },
  { header: 'Ghi sổ lúc', read: ({ posted_at }) => posted_at && toLocalDateTime(new Date(posted_at)) },
  { header: 'Hủy lúc', read: ({ cancelled_at }) => cancelled_at && toLocalDateTime(new Date(cancelled_at)) },
  { header: 'Doanh thu chưa VAT', read: ({ revenue }) => revenue },
  { header: 'Giá vốn', read: ({ cost }) => cost },
  { header: 'Người lập', read: ({ created_by }) => created_by.name },
]
