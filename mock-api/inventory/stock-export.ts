import type { StockLine } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

export const STOCK_COLUMNS: readonly CsvColumn<StockLine>[] = [
  { header: 'Kho', read: ({ warehouse }) => warehouse.name },
  { header: 'SKU', read: ({ product }) => product.sku },
  { header: 'Tên sản phẩm', read: ({ product }) => product.name },
  { header: 'Đơn vị cơ bản', read: ({ product }) => product.unit },
  { header: 'Tồn kho', read: ({ on_hand }) => on_hand },
  { header: 'Đã giữ', read: ({ reserved }) => reserved },
  { header: 'Có thể bán', read: ({ available }) => available },
  { header: 'Sắp về', read: ({ incoming }) => incoming },
  { header: 'Mức cần đặt thêm', read: ({ product }) => product.reorder_point },
  { header: 'Sắp hết', read: ({ is_low }) => (is_low ? 'Có' : '') },
  { header: 'Giá vốn', read: ({ average_cost }) => average_cost },
  { header: 'Giá trị', read: ({ value }) => value },
]
