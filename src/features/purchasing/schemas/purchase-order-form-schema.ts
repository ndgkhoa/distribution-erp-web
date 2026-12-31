import { z } from 'zod'

import type { PurchaseOrder, PurchaseOrderRequest } from '@/shared/api/generated/types.gen'
import { toFormLine, zOrderLine } from '@/shared/lib/order-line'
import { isBlank, toDiscount, toQuantity } from '@/shared/lib/quantity-text'

export const zPurchaseOrderForm = z.object({
  supplier: z
    .object({ id: z.string(), name: z.string() })
    .nullable()
    .refine((supplier) => supplier !== null, { error: 'required' }),
  warehouse_id: z.string().min(1),
  expected_on: z.string(),
  note: z.string().max(500),
  lines: z.array(zOrderLine).refine((lines) => lines.length > 0, { error: 'lines_required' }),
})

export type PurchaseOrderFormValues = z.input<typeof zPurchaseOrderForm>

const EMPTY_FORM: PurchaseOrderFormValues = {
  supplier: null,
  warehouse_id: '',
  expected_on: '',
  note: '',
  lines: [],
}

export function toOrderFormValues(order: PurchaseOrder | undefined): PurchaseOrderFormValues {
  if (!order) return EMPTY_FORM
  return {
    supplier: order.supplier,
    warehouse_id: order.warehouse.id,
    expected_on: order.expected_on ?? '',
    note: order.note ?? '',
    lines: order.lines.map(toFormLine),
  }
}

export function toOrderRequest(values: PurchaseOrderFormValues): PurchaseOrderRequest {
  return {
    supplier_id: values.supplier?.id ?? '',
    warehouse_id: values.warehouse_id,
    expected_on: values.expected_on || null,
    note: isBlank(values.note) ? null : values.note.trim(),
    lines: values.lines.map((line) => ({
      product_id: line.product_id,
      unit_id: line.unit_id,
      quantity: toQuantity(line.quantity),
      unit_price: toQuantity(line.unit_price),
      discount_percent: toDiscount(line.discount),
    })),
  }
}
