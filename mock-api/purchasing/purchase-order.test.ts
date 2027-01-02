import { describe, expect, it } from 'vitest'

import type { PurchaseOrderStatus } from '#mock-api/purchasing/purchase-order.ts'
import { PurchaseOrder } from '#mock-api/purchasing/purchase-order.ts'

const ORIGIN = {
  id: 'po-1',
  number: 'PO-2027-00001',
  orderedOn: '2027-01-04',
  createdBy: 'buyer',
  createdAt: '2027-01-04T02:00:00Z',
}
const WATER = {
  productId: 'water',
  unitId: 'carton',
  factor: 24,
  quantity: 2,
  unitPrice: 70_000,
  discountPercent: 0,
  vatPercent: 10,
}
const TEA = { ...WATER, productId: 'tea', factor: 1, quantity: 10, unitPrice: 6000 }
const PLAN = { supplierId: 's1', warehouseId: 'wh-1', expectedOn: null, note: null, lines: [WATER, TEA] }

const VERBS = {
  edit: (order: PurchaseOrder) => {
    order.edit(PLAN, 'buyer')
  },
  submit: (order: PurchaseOrder) => {
    order.submit('buyer', 0)
  },
  approve: (order: PurchaseOrder) => {
    order.approve('manager')
  },
  reject: (order: PurchaseOrder) => {
    order.reject()
  },
  cancel: (order: PurchaseOrder) => {
    order.cancel()
  },
  close: (order: PurchaseOrder) => {
    order.close()
  },
  receive: (order: PurchaseOrder) => {
    order.receive([{ productId: 'water', quantity: 1 }])
  },
}
type Verb = keyof typeof VERBS

const ALLOWED: Readonly<Record<PurchaseOrderStatus, Partial<Record<Verb, PurchaseOrderStatus>>>> = {
  draft: { edit: 'draft', submit: 'pending_approval', cancel: 'cancelled' },
  pending_approval: { approve: 'approved', reject: 'draft', cancel: 'cancelled' },
  approved: { cancel: 'cancelled', close: 'closed', receive: 'approved' },
  completed: {},
  closed: {},
  cancelled: {},
}
const STATUSES = [
  'draft',
  'pending_approval',
  'approved',
  'completed',
  'closed',
  'cancelled',
] as const satisfies readonly PurchaseOrderStatus[]
const VERB_NAMES = [
  'edit',
  'submit',
  'approve',
  'reject',
  'cancel',
  'close',
  'receive',
] as const satisfies readonly Verb[]

function orderIn(status: PurchaseOrderStatus): PurchaseOrder {
  return PurchaseOrder.restore({ ...PurchaseOrder.create(ORIGIN, PLAN).toProps(), status })
}

describe('PurchaseOrder', () => {
  it.each(STATUSES.flatMap((status) => VERB_NAMES.map((verb) => ({ status, verb }))))(
    'answers $verb in $status as the table says',
    ({ status, verb }) => {
      const order = orderIn(status)
      const next = ALLOWED[status][verb]

      if (next) {
        VERBS[verb](order)
        expect(order.toProps().status).toBe(next)
      } else {
        expect(() => {
          VERBS[verb](order)
        }).toThrow('invalid_state')
      }
    },
  )

  it('refuses approval by its creator', () => {
    expect(() => {
      orderIn('pending_approval').approve('buyer')
    }).toThrow('self_approval_forbidden')
  })

  it.each(['editor', 'submitter'])('refuses approval by its %s', (userId) => {
    const order = orderIn('draft')
    order.edit(PLAN, 'editor')
    order.submit('submitter', 0)

    expect(() => {
      order.approve(userId)
    }).toThrow('self_approval_forbidden')
    order.approve('manager')
    expect(order.toProps().status).toBe('approved')
  })

  it('takes the VAT rate of the day it is sent, and says so', () => {
    const order = orderIn('draft')

    expect(order.renewVat(new Map([['water', 8]]))).toEqual([
      { field: 'water', attribute: 'vat_percent', from: 10, to: 8 },
      { field: 'total', from: 220_000, to: 217_200 },
    ])
    expect(order.renewVat(new Map([['water', 8]]))).toEqual([])
  })

  it('needs lines to be submitted, each product once', () => {
    expect(() => {
      PurchaseOrder.create(ORIGIN, { ...PLAN, lines: [] }).submit('buyer', 0)
    }).toThrow('order_has_no_lines')
    expect(() => PurchaseOrder.create(ORIGIN, { ...PLAN, lines: [WATER, WATER] })).toThrow('product_repeated')
  })

  it.each([
    { threshold: 220_000, status: 'pending_approval' },
    { threshold: 220_001, status: 'approved' },
  ])('is $status when submitted under a threshold of $threshold', ({ threshold, status }) => {
    const order = orderIn('draft')
    order.submit('buyer', threshold)

    expect(order.totals.total.amount).toBe(220_000)
    expect(order.toProps().status).toBe(status)
  })

  it('completes with the last goods and opens again when they are taken back', () => {
    const order = orderIn('approved')
    order.receive([{ productId: 'water', quantity: 48 }])
    expect([order.receiptStatus, order.toProps().status]).toEqual(['partial', 'approved'])

    order.receive([{ productId: 'tea', quantity: 10 }])
    expect([order.receiptStatus, order.toProps().status]).toEqual(['full', 'completed'])

    order.takeBack([{ productId: 'tea', quantity: 10 }])
    expect([order.receiptStatus, order.toProps().status]).toEqual(['partial', 'approved'])
  })

  it('stays closed when goods are taken back', () => {
    const order = orderIn('approved')
    order.receive([{ productId: 'tea', quantity: 4 }])
    order.close()
    order.takeBack([{ productId: 'tea', quantity: 4 }])

    expect(order.toProps().status).toBe('closed')
  })

  it('refuses more than is open, unknown products, and cancelling after receipt', () => {
    const order = orderIn('approved')
    order.receive([{ productId: 'water', quantity: 40 }])

    expect(() => {
      order.receive([{ productId: 'water', quantity: 9 }])
    }).toThrow('over_receipt')
    expect(() => {
      order.receive([{ productId: 'milk', quantity: 1 }])
    }).toThrow('line_not_found')
    expect(() => {
      order.cancel()
    }).toThrow('already_received')
  })

  it('tells what an edit changed', () => {
    const changes = orderIn('draft').edit(
      { ...PLAN, supplierId: 's2', lines: [{ ...WATER, quantity: 3, unitPrice: 60_000 }] },
      'buyer',
    )

    expect(changes).toEqual([
      { field: 'supplierId', from: 's1', to: 's2' },
      { field: 'water', from: 48, to: 72 },
      { field: 'tea', from: 10, to: null },
      { field: 'water', attribute: 'unit_price', from: 70_000, to: 60_000 },
      { field: 'total', from: 220_000, to: 198_000 },
    ])
  })
})
