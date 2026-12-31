import { toLocalDateTime } from '#kernel/local-date.ts'
import type { GoodsReceiptSummary } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

const STATUSES = { draft: 'Nháp', posted: 'Đã ghi sổ', cancelled: 'Đã hủy' } as const

export const GOODS_RECEIPT_COLUMNS: readonly CsvColumn<GoodsReceiptSummary>[] = [
  { header: 'Số phiếu', read: ({ number }) => number },
  { header: 'Trạng thái', read: ({ status }) => STATUSES[status] },
  { header: 'Đơn mua hàng', read: ({ order }) => order.name },
  { header: 'Nhà cung cấp', read: ({ supplier }) => supplier.name },
  { header: 'Kho nhận', read: ({ warehouse }) => warehouse.name },
  { header: 'Số phiếu giao hàng', read: ({ delivery_note }) => delivery_note },
  { header: 'Ghi sổ lúc', read: ({ posted_at }) => posted_at && toLocalDateTime(new Date(posted_at)) },
  { header: 'Người lập', read: ({ created_by }) => created_by.name },
]
