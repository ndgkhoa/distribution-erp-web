import type { Product } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

const STATUSES = { selling: 'Đang bán', stopped: 'Ngừng bán' } as const

export const PRODUCT_COLUMNS: readonly CsvColumn<Product>[] = [
  { header: 'SKU', read: ({ sku }) => sku },
  { header: 'Tên sản phẩm', read: ({ name }) => name },
  { header: 'Mã vạch', read: ({ barcode }) => barcode },
  { header: 'Nhóm hàng', read: ({ category }) => category.name },
  { header: 'Đơn vị cơ bản', read: ({ base_unit }) => base_unit.name },
  { header: 'Giá bán chưa VAT', read: ({ sale_price }) => sale_price },
  { header: 'Giá mua chưa VAT', read: ({ purchase_price }) => purchase_price },
  { header: 'Nhóm thuế VAT', read: ({ vat_category }) => vat_category.name },
  { header: 'Mức cần đặt thêm', read: ({ reorder_point }) => reorder_point },
  { header: 'Trạng thái', read: ({ status }) => STATUSES[status] },
]
