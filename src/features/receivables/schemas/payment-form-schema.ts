import { z } from 'zod'

import type {
  OpenDebt,
  Payment,
  PaymentAllocationRequest,
  PaymentRequest,
} from '@/shared/api/generated/types.gen'
import { zNamedReference, zPaymentMethod } from '@/shared/api/generated/zod.gen'
import { isAmount, isBlank, toQuantity } from '@/shared/lib/quantity-text'
import { spreadOver } from '#kernel/allocation.ts'

const MAX_AMOUNT = 1_000_000_000_000

const zAllocationRow = z
  .object({
    delivery: zNamedReference,
    due_on: z.string().nullable(),
    open: z.number(),
    amount: z.string().refine((text) => isBlank(text) || isAmount(text), 'invalid'),
  })
  .refine((row) => toQuantity(row.amount) <= row.open, { error: 'over_debt' })

export type AllocationRow = z.input<typeof zAllocationRow>

const ABOVE_PAYMENT = { error: 'above_payment', path: ['allocations'] }

function isCovered(payment: { amount: number; allocations: readonly AllocationRow[] }): boolean {
  return sumRows(payment.allocations) <= payment.amount
}

export const zPaymentForm = z
  .object({
    customer: zNamedReference.nullable().refine((customer) => customer !== null, 'required'),
    method: zPaymentMethod,
    amount: z.number().int().min(1).max(MAX_AMOUNT),
    payer: z.string().max(100),
    bank_reference: z.string().max(50),
    note: z.string().max(500),
    allocations: z.array(zAllocationRow),
  })
  .refine(isCovered, ABOVE_PAYMENT)

export const zReallocationForm = z
  .object({ amount: z.number(), allocations: z.array(zAllocationRow) })
  .refine(isCovered, ABOVE_PAYMENT)

export type PaymentFormValues = z.input<typeof zPaymentForm>

export const EMPTY_PAYMENT: PaymentFormValues = {
  customer: null,
  method: 'transfer',
  amount: Number.NaN,
  payer: '',
  bank_reference: '',
  note: '',
  allocations: [],
}

export function sumRows(rows: readonly AllocationRow[]): number {
  return rows.reduce((sum, { amount }) => sum + toQuantity(amount), 0)
}

export function spreadByDueDate(amount: number, debts: readonly OpenDebt[]): AllocationRow[] {
  const parts = spreadOver(
    Number.isSafeInteger(amount) ? amount : 0,
    debts.map(({ open }) => open),
  )
  return debts.map(({ delivery, due_on, open }, index) => ({
    delivery,
    due_on,
    open,
    amount: String(parts[index] ?? 0),
  }))
}

export function toAllocationRows({ allocations }: Payment, debts: readonly OpenDebt[]): AllocationRow[] {
  const paidIds = new Set(allocations.map(({ delivery }) => delivery.id))
  return [
    ...allocations.map(({ delivery, due_on, open, amount }) => ({
      delivery,
      due_on,
      open: open + amount,
      amount: String(amount),
    })),
    ...debts
      .filter(({ delivery }) => !paidIds.has(delivery.id))
      .map(({ delivery, due_on, open }) => ({ delivery, due_on, open, amount: '0' })),
  ].toSorted((first, second) => (first.due_on ?? '').localeCompare(second.due_on ?? ''))
}

export function toAllocationRequests(rows: readonly AllocationRow[]): PaymentAllocationRequest[] {
  return rows
    .map(({ delivery, amount }) => ({ delivery_id: delivery.id, amount: toQuantity(amount) }))
    .filter(({ amount }) => amount > 0)
}

export function toPaymentRequest(
  { customer, method, amount, payer, bank_reference, note, allocations }: PaymentFormValues,
  isChosenByHand: boolean,
): PaymentRequest {
  return {
    customer_id: customer?.id ?? '',
    method,
    amount,
    payer: toText(payer),
    bank_reference: method === 'transfer' ? toText(bank_reference) : null,
    note: toText(note),
    ...(isChosenByHand && { allocations: toAllocationRequests(allocations) }),
  }
}

function toText(text: string): string | null {
  return isBlank(text) ? null : text.trim()
}
