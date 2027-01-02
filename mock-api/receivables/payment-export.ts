import { toLocalDateTime } from '#kernel/local-date.ts'
import type { PaymentSummary } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

const STATUSES = { posted: 'Đã thu', cancelled: 'Đã hủy' } as const
const METHODS = { cash: 'Tiền mặt', transfer: 'Chuyển khoản' } as const

export const PAYMENT_COLUMNS: readonly CsvColumn<PaymentSummary>[] = [
  { header: 'Số phiếu', read: ({ number }) => number },
  { header: 'Trạng thái', read: ({ status }) => STATUSES[status] },
  { header: 'Khách hàng', read: ({ customer }) => customer.name },
  { header: 'Hình thức', read: ({ method }) => METHODS[method] },
  { header: 'Thu lúc', read: ({ created_at }) => toLocalDateTime(new Date(created_at)) },
  { header: 'Hủy lúc', read: ({ cancelled_at }) => cancelled_at && toLocalDateTime(new Date(cancelled_at)) },
  { header: 'Số tiền', read: ({ amount }) => amount },
  { header: 'Còn trả trước', read: ({ prepaid }) => prepaid },
  { header: 'Người lập', read: ({ created_by }) => created_by.name },
]
