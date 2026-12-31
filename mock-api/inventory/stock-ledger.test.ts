import 'fake-indexeddb/auto'

import { beforeEach, describe, expect, it } from 'vitest'

import { Database } from '#mock-api/database.ts'
import type { StockBalanceProps } from '#mock-api/inventory/stock-balance.ts'
import type { StockChange } from '#mock-api/inventory/stock-ledger.ts'
import { StockLedger } from '#mock-api/inventory/stock-ledger.ts'
import type { StockDocumentReference } from '#mock-api/inventory/stock-movement-record.ts'

const ITEM = { warehouseId: 'wh-1', productId: 'product-1' }
const WAREHOUSES = ['wh-1', 'wh-2']
const PRODUCTS = ['product-1', 'product-2']
const STEPS = 60

let database: Database
let ledger: StockLedger

beforeEach(() => {
  database = new Database(crypto.randomUUID())
  ledger = new StockLedger(database, () => new Date('2027-01-04T02:00:00Z'))
})

function documentOf(id: string): StockDocumentReference {
  return { type: 'goods_receipt', id, number: id, actorId: 'user-1' }
}

async function readBalance(): Promise<StockBalanceProps | undefined> {
  return database.stockBalances.get([ITEM.warehouseId, ITEM.productId])
}

async function sumMovements(): Promise<StockBalanceProps[]> {
  const sums = new Map<string, StockBalanceProps>()
  await database.stockMovements.each(({ warehouseId, productId, quantity, value }) => {
    const key = `${warehouseId}/${productId}`
    const sum = sums.get(key) ?? { warehouseId, productId, onHand: 0, value: 0 }
    sums.set(key, { ...sum, onHand: sum.onHand + quantity, value: sum.value + value })
  })
  return [...sums.values()]
}

function createRandom(seed: number): (limit: number) => number {
  let state = seed
  return (limit) => {
    state = (state * 48_271) % 2_147_483_647
    return state % limit
  }
}

function randomChange(random: (limit: number) => number): StockChange {
  const item = {
    warehouseId: WAREHOUSES[random(2)] ?? '',
    productId: PRODUCTS[random(2)] ?? '',
    quantity: random(20) + 1,
  }
  return random(5) < 3 ? { ...item, direction: 'in', value: random(100_000) } : { ...item, direction: 'out' }
}

describe('StockLedger', () => {
  it('writes a movement with the quantity left after it', async () => {
    await ledger.post(documentOf('a'), [{ ...ITEM, direction: 'in', quantity: 10, value: 1000 }])
    await ledger.post(documentOf('b'), [{ ...ITEM, direction: 'out', quantity: 4 }])

    const movements = await database.stockMovements.toArray()
    expect(movements.map(({ quantity, value, onHandAfter }) => [quantity, value, onHandAfter])).toEqual([
      [10, 1000, 10],
      [-4, -400, 6],
    ])
  })

  it('writes nothing when one line is short', async () => {
    await ledger.post(documentOf('a'), [{ ...ITEM, direction: 'in', quantity: 10, value: 1000 }])

    await expect(
      ledger.post(documentOf('b'), [
        { ...ITEM, direction: 'out', quantity: 4 },
        { ...ITEM, direction: 'out', quantity: 7 },
      ]),
    ).rejects.toThrow('insufficient_stock')
    expect(await readBalance()).toMatchObject({ onHand: 10, value: 1000 })
    expect(await database.stockMovements.count()).toBe(1)
  })

  it('restores quantity and value when a document is reversed at a later average', async () => {
    await ledger.post(documentOf('a'), [{ ...ITEM, direction: 'in', quantity: 10, value: 1000 }])
    await ledger.post(documentOf('b'), [{ ...ITEM, direction: 'out', quantity: 4 }])
    await ledger.post(documentOf('c'), [{ ...ITEM, direction: 'in', quantity: 10, value: 2000 }])

    await ledger.reverse(documentOf('b'))
    expect(await readBalance()).toMatchObject({ onHand: 20, value: 3000 })
    await ledger.reverse(documentOf('c'))
    expect(await readBalance()).toMatchObject({ onHand: 10, value: 1000 })
  })

  it.each([1, 2, 3, 4, 5])('keeps balances equal to the sum of movements, sequence %d', async (seed) => {
    const random = createRandom(seed)
    const posted: string[] = []

    for (let step = 0; step < STEPS; step += 1) {
      const isReversal = posted.length > 0 && random(4) === 0
      const id = isReversal ? (posted.splice(random(posted.length), 1)[0] ?? '') : `document-${step}`
      const work = isReversal
        ? ledger.reverse(documentOf(id))
        : ledger.post(documentOf(id), [randomChange(random), randomChange(random)])
      const isDone = await work.then(
        () => true,
        () => false,
      )
      if (isDone !== isReversal) posted.push(id)
    }

    const balances = await database.stockBalances.toArray()
    expect(balances.length).toBeGreaterThan(0)
    expect(balances.every(({ onHand, value }) => onHand >= 0 && value >= 0)).toBe(true)
    expect(balances.every(({ onHand, value }) => onHand > 0 || value === 0)).toBe(true)
    expect(await sumMovements()).toEqual(expect.arrayContaining(balances))
  })
})
