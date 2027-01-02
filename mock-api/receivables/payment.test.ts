import { describe, expect, it } from 'vitest'

import { Payment } from '#mock-api/receivables/payment.ts'

const ORIGIN = {
  id: 'payment-1',
  number: 'PM-2027-00001',
  createdBy: 'user-accountant',
  createdAt: '2027-01-04T02:00:00Z',
}
const CONTENT = {
  customerId: 'partner-8',
  method: 'cash',
  payer: null,
  bankReference: null,
  note: null,
} as const
const OPEN = new Map([
  ['delivery-1', 600],
  ['delivery-2', 500],
])

function pay(amount: number): Payment {
  return Payment.record(ORIGIN, { ...CONTENT, amount }, { allocations: [], openAmounts: OPEN })
}

describe('Payment', () => {
  it('keeps what pays no debt as a prepayment', () => {
    const payment = pay(1000)

    payment.allocate({ allocations: [{ deliveryId: 'delivery-1', amount: 600 }], openAmounts: OPEN })

    expect(payment.prepaid).toBe(400)
  })

  it.each([
    { code: 'over_allocation', ids: ['delivery-1'], amount: 601 },
    { code: 'over_allocation', ids: ['delivery-3'], amount: 1 },
    { code: 'delivery_repeated', ids: ['delivery-1', 'delivery-1'], amount: 1 },
  ])('refuses $amount for $ids with $code', ({ code, ids, amount }) => {
    const allocations = ids.map((deliveryId) => ({ deliveryId, amount }))

    expect(() => pay(1000).allocate({ allocations, openAmounts: OPEN })).toThrow(code)
  })

  it('pays no more than the money received', () => {
    const allocations = [...OPEN].map(([deliveryId, amount]) => ({ deliveryId, amount }))

    expect(() => pay(1000).allocate({ allocations, openAmounts: OPEN })).toThrow('allocated_above_payment')
  })

  it('can give a debt again what it already paid of it', () => {
    const payment = pay(600)
    payment.allocate({ allocations: [{ deliveryId: 'delivery-1', amount: 600 }], openAmounts: OPEN })

    const changes = payment.allocate({
      allocations: [{ deliveryId: 'delivery-1', amount: 250 }],
      openAmounts: new Map(),
    })

    expect(changes).toEqual([{ field: 'delivery-1', attribute: 'amount', from: 600, to: 250 }])
    expect(payment.prepaid).toBe(350)
  })

  it('pays a new debt with no more than the prepayment left', () => {
    const payment = pay(1000)
    payment.allocate({ allocations: [{ deliveryId: 'delivery-1', amount: 600 }], openAmounts: OPEN })

    payment.useCreditFor('delivery-9', 700)

    expect(payment.prepaid).toBe(0)
    expect(payment.toProps().allocations).toContainEqual({ deliveryId: 'delivery-9', amount: 400 })
  })

  it('takes the money back from a released delivery', () => {
    const payment = pay(600)
    payment.allocate({ allocations: [{ deliveryId: 'delivery-1', amount: 600 }], openAmounts: OPEN })

    payment.release('delivery-1')

    expect(payment.prepaid).toBe(600)
  })

  it('has no prepayment once cancelled, and changes no more', () => {
    const payment = pay(600)

    payment.cancel('2027-01-05T02:00:00Z')

    expect(payment.prepaid).toBe(0)
    expect(() => payment.allocate({ allocations: [], openAmounts: OPEN })).toThrow('invalid_state')
    expect(() => {
      payment.cancel('2027-01-06T02:00:00Z')
    }).toThrow('invalid_state')
  })
})
