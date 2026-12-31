import { describe, expect, it } from 'vitest'

import type { SalesOrderStatus } from '#mock-api/generated/types.gen.ts'
import { SalesOrder } from '#mock-api/sales/sales-order.ts'

const ORIGIN = {
  id: 'so-1',
  number: 'SO-2027-00001',
  orderedOn: '2027-01-04',
  createdBy: 'sales',
  createdAt: '2027-01-04T02:00:00Z',
}
const WATER = {
  productId: 'water',
  unitId: 'carton',
  factor: 24,
  quantity: 2,
  unitPrice: 108_000,
  discountPercent: 0,
  vatPercent: 10,
}
const TEA = { ...WATER, productId: 'tea', factor: 1, quantity: 10, unitPrice: 8500 }
const PLAN = {
  customerId: 'c1',
  warehouseId: 'wh-1',
  deliveryAddress: '12 Lê Lợi',
  expectedOn: null,
  note: null,
  lines: [WATER, TEA],
}
const ENOUGH = new Map([
  ['wh-1/water', 48],
  ['wh-1/tea', 10],
])

const VERBS = {
  edit: (order: SalesOrder) => {
    order.edit(PLAN)
  },
  confirm: (order: SalesOrder) => {
    order.confirm(ENOUGH)
  },
  deliver: (order: SalesOrder) => {
    order.deliver([{ productId: 'water', quantity: 1 }])
  },
  close: (order: SalesOrder) => {
    order.close()
  },
  cancel: (order: SalesOrder) => {
    order.cancel()
  },
}
type Verb = keyof typeof VERBS

const ALLOWED: Readonly<Record<SalesOrderStatus, Partial<Record<Verb, SalesOrderStatus>>>> = {
  draft: { edit: 'draft', confirm: 'confirmed', cancel: 'cancelled' },
  confirmed: { deliver: 'confirmed', close: 'closed', cancel: 'cancelled' },
  completed: {},
  closed: {},
  cancelled: {},
}
const STATUSES = [
  'draft',
  'confirmed',
  'completed',
  'closed',
  'cancelled',
] as const satisfies readonly SalesOrderStatus[]
const VERB_NAMES = ['edit', 'confirm', 'deliver', 'close', 'cancel'] as const satisfies readonly Verb[]

function orderIn(status: SalesOrderStatus): SalesOrder {
  return SalesOrder.restore({ ...SalesOrder.create(ORIGIN, PLAN).toProps(), status })
}

describe('SalesOrder', () => {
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

  it('names the lines that stock does not cover', () => {
    const order = orderIn('draft')

    expect(order.listShort(new Map([['wh-1/water', 47]]))).toEqual(['water', 'tea'])
    expect(order.listShort(new Map([...ENOUGH, ['wh-1/tea', 9]]))).toEqual(['tea'])
    expect(() => {
      order.confirm(new Map())
    }).toThrow('insufficient_stock')
    expect(order.toProps().status).toBe('draft')
  })

  it('needs lines to be confirmed', () => {
    expect(() => {
      SalesOrder.create(ORIGIN, { ...PLAN, lines: [] }).confirm(ENOUGH)
    }).toThrow('order_has_no_lines')
  })

  it('completes with the last goods and opens again when they come back', () => {
    const order = orderIn('confirmed')
    order.deliver([{ productId: 'water', quantity: 48 }])
    expect([order.deliveryStatus, order.toProps().status]).toEqual(['partial', 'confirmed'])
    expect(() => {
      order.cancel()
    }).toThrow('already_delivered')
    expect(() => {
      order.deliver([{ productId: 'tea', quantity: 11 }])
    }).toThrow('over_delivery')

    order.deliver([{ productId: 'tea', quantity: 10 }])
    expect([order.deliveryStatus, order.toProps().status]).toEqual(['full', 'completed'])

    order.takeBack([{ productId: 'tea', quantity: 10 }])
    expect([order.deliveryStatus, order.toProps().status]).toEqual(['partial', 'confirmed'])
  })

  it('stays closed when goods come back', () => {
    const order = orderIn('confirmed')
    order.deliver([{ productId: 'tea', quantity: 4 }])
    order.close()
    order.takeBack([{ productId: 'tea', quantity: 4 }])

    expect(order.toProps().status).toBe('closed')
  })

  it('tells what an edit changed', () => {
    const changes = orderIn('draft').edit({ ...PLAN, deliveryAddress: '5 Hai Bà Trưng', lines: [WATER] })

    expect(changes).toEqual([
      { field: 'deliveryAddress', from: '12 Lê Lợi', to: '5 Hai Bà Trưng' },
      { field: 'tea', from: 10, to: null },
      { field: 'total', from: 331_100, to: 237_600 },
    ])
  })
})
