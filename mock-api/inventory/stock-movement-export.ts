import { toLocalDateTime } from '#kernel/local-date.ts'
import type { StockMovement } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

const DOCUMENT_TYPES = {
  goods_receipt: 'Nhập kho',
  delivery: 'Xuất kho',
  stock_transfer: 'Chuyển kho',
  stock_count: 'Kiểm kê',
} as const

export const STOCK_MOVEMENT_COLUMNS: readonly CsvColumn<StockMovement>[] = [
  { header: 'Thời gian', read: ({ at }) => toLocalDateTime(new Date(at)) },
  { header: 'Loại chứng từ', read: ({ document_type }) => DOCUMENT_TYPES[document_type] },
  { header: 'Số chứng từ', read: ({ document_number }) => document_number },
  { header: 'Hủy phiếu', read: ({ is_reversal }) => (is_reversal ? 'Có' : '') },
  { header: 'Kho', read: ({ warehouse }) => warehouse.name },
  { header: 'SKU', read: ({ product }) => product.sku },
  { header: 'Tên sản phẩm', read: ({ product }) => product.name },
  { header: 'Đơn vị cơ bản', read: ({ product }) => product.unit },
  { header: 'Thay đổi', read: ({ quantity }) => quantity },
  { header: 'Tồn sau đó', read: ({ on_hand_after }) => on_hand_after },
  { header: 'Giá trị', read: ({ value }) => value },
  { header: 'Người ghi', read: ({ created_by }) => created_by.name },
]
