import { z } from 'zod'

import type { StockCountEntry, StockCountLine } from '@/shared/api/generated/types.gen'
import { isBlank, isQuantity, toQuantity } from '@/shared/lib/quantity-text'

const zCountedText = z.string().refine((text) => isBlank(text) || isQuantity(text), 'invalid')

export const zStockCountForm = z.object({
  lines: z.array(z.object({ counted: zCountedText, reason: z.string().max(200) })),
})

export type StockCountFormValues = z.infer<typeof zStockCountForm>
type FormLine = StockCountFormValues['lines'][number]

export function toCountFormValues(lines: readonly StockCountLine[]): StockCountFormValues {
  return {
    lines: lines.map(({ counted, reason }) => ({
      counted: counted === null ? '' : String(counted),
      reason: reason ?? '',
    })),
  }
}

export function readDifference(line: StockCountLine, entered: FormLine | undefined): number | null {
  const text = entered?.counted ?? ''
  return isQuantity(text) ? toQuantity(text) - line.recorded : null
}

export function toCountEntries(
  lines: readonly StockCountLine[],
  values: StockCountFormValues,
): StockCountEntry[] {
  return lines.map(({ product }, index) => {
    const { counted = '', reason = '' } = values.lines[index] ?? {}
    return {
      product_id: product.id,
      counted: isBlank(counted) ? null : toQuantity(counted),
      reason: isBlank(reason) ? null : reason.trim(),
    }
  })
}
