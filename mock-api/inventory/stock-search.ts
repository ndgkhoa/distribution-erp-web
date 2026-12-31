import type { z } from 'zod'

import { toSearchText } from '#kernel/search-text.ts'
import type { StockLine } from '#mock-api/generated/types.gen.ts'
import type { zListStockQuery } from '#mock-api/generated/zod.gen.ts'

export type StockQuery = z.output<typeof zListStockQuery>
type Comparison = (a: StockLine, b: StockLine) => number

const COLLATOR = new Intl.Collator('vi', { numeric: true })

const COMPARISONS = {
  name: byName,
  on_hand: (a, b) => a.on_hand - b.on_hand || byName(a, b),
  available: (a, b) => a.available - b.available || byName(a, b),
  '-name': (a, b) => byName(b, a),
  '-on_hand': (a, b) => b.on_hand - a.on_hand || byName(a, b),
  '-available': (a, b) => b.available - a.available || byName(a, b),
} as const satisfies Record<StockQuery['sort'], Comparison>

export function searchStock(lines: readonly StockLine[], query: StockQuery): StockLine[] {
  return lines.filter((line) => isMatch(line, query)).toSorted(COMPARISONS[query.sort])
}

function isMatch(
  { product, warehouse, on_hand, is_low }: StockLine,
  { q = '', product_id, warehouse_id, level }: StockQuery,
): boolean {
  const isLevel = { low: is_low, out: on_hand === 0 }
  return (
    toSearchText(`${product.name} ${product.sku}`).includes(toSearchText(q)) &&
    (!product_id || product.id === product_id) &&
    (!warehouse_id || warehouse.id === warehouse_id) &&
    (!level || isLevel[level])
  )
}

function byName(a: StockLine, b: StockLine): number {
  return (
    COLLATOR.compare(a.product.name, b.product.name) || COLLATOR.compare(a.warehouse.name, b.warehouse.name)
  )
}
