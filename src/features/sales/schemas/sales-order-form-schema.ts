import { z } from 'zod'

import type { Partner, SalesOrder, SalesOrderRequest } from '@/shared/api/generated/types.gen'
import { toFormLine, zOrderLine } from '@/shared/lib/order-line'
import { isBlank, toDiscount, toQuantity } from '@/shared/lib/quantity-text'

export const zSalesOrderForm = z.object({
  customer: z
    .object({ id: z.string(), name: z.string() })
    .nullable()
    .refine((customer) => customer !== null, { error: 'required' }),
  warehouse_id: z.string().min(1),
  delivery_address: z.string().trim().min(1).max(300),
  expected_on: z.string(),
  note: z.string().max(500),
  lines: z.array(zOrderLine).refine((lines) => lines.length > 0, { error: 'lines_required' }),
})

export type SalesOrderFormValues = z.input<typeof zSalesOrderForm>

const EMPTY_FORM: SalesOrderFormValues = {
  customer: null,
  warehouse_id: '',
  delivery_address: '',
  expected_on: '',
  note: '',
  lines: [],
}

export function toOrderFormValues(order: SalesOrder | undefined): SalesOrderFormValues {
  if (!order) return EMPTY_FORM
  return {
    customer: order.customer,
    warehouse_id: order.warehouse.id,
    delivery_address: order.delivery_address,
    expected_on: order.expected_on ?? '',
    note: order.note ?? '',
    lines: order.lines.map(toFormLine),
  }
}

export function toOrderRequest(values: SalesOrderFormValues): SalesOrderRequest {
  return {
    customer_id: values.customer?.id ?? '',
    warehouse_id: values.warehouse_id,
    delivery_address: values.delivery_address.trim(),
    expected_on: values.expected_on || null,
    note: isBlank(values.note) ? null : values.note.trim(),
    lines: values.lines.map((line) => ({
      product_id: line.product_id,
      unit_id: line.unit_id,
      quantity: toQuantity(line.quantity),
      discount_percent: toDiscount(line.discount),
    })),
  }
}

export function toFirstAddress({ delivery_addresses, billing_address }: Partner): string {
  return delivery_addresses[0]?.address ?? billing_address
}
