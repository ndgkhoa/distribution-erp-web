import type { z } from 'zod'

import { toSearchText } from '#kernel/search-text.ts'
import type { ProductRecord } from '#mock-api/catalog/product-record.ts'
import type { zListProductsQuery } from '#mock-api/generated/zod.gen.ts'

export type ProductQuery = z.output<typeof zListProductsQuery>
type Comparison = (a: ProductRecord, b: ProductRecord) => number

const COLLATOR = new Intl.Collator('vi', { numeric: true })

const COMPARISONS = {
  name: (a, b) => COLLATOR.compare(a.name, b.name),
  sku: (a, b) => COLLATOR.compare(a.sku, b.sku),
  sale_price: (a, b) => a.salePrice - b.salePrice || COLLATOR.compare(a.name, b.name),
  '-name': (a, b) => COLLATOR.compare(b.name, a.name),
  '-sku': (a, b) => COLLATOR.compare(b.sku, a.sku),
  '-sale_price': (a, b) => b.salePrice - a.salePrice || COLLATOR.compare(a.name, b.name),
} as const satisfies Record<ProductQuery['sort'], Comparison>

export function searchProducts(products: readonly ProductRecord[], query: ProductQuery): ProductRecord[] {
  return products.filter((product) => isMatch(product, query)).toSorted(COMPARISONS[query.sort])
}

function isMatch(product: ProductRecord, { q = '', category_id, status }: ProductQuery): boolean {
  const searchText = toSearchText(`${product.name} ${product.sku} ${product.barcode ?? ''}`)
  return (
    searchText.includes(toSearchText(q)) &&
    (!category_id || product.categoryId === category_id) &&
    (!status || product.isSelling === (status === 'selling'))
  )
}
