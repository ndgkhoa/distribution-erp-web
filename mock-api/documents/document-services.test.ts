import 'fake-indexeddb/auto'

import { beforeEach, describe, expect, it } from 'vitest'

import { Database } from '#mock-api/database.ts'
import { DocumentHistory } from '#mock-api/documents/document-history.ts'
import { DocumentNumbers } from '#mock-api/documents/document-numbers.ts'
import { assertCurrentVersion } from '#mock-api/documents/document-version.ts'
import { Idempotency } from '#mock-api/documents/idempotency.ts'

const REQUEST = { key: 'k1', actorId: 'u1', fingerprint: 'body-a' }

let database: Database
let numbers: DocumentNumbers
let idempotency: Idempotency

beforeEach(() => {
  database = new Database(crypto.randomUUID())
  numbers = new DocumentNumbers(database)
  idempotency = new Idempotency(database)
})

async function takeNumber(): Promise<string> {
  return database.transact(() => numbers.next('PO', 2027))
}

describe('DocumentNumbers', () => {
  it('gives different numbers to requests made together', async () => {
    const taken = await Promise.all([takeNumber(), takeNumber(), takeNumber()])

    expect(taken.sort()).toEqual(['PO-2027-00001', 'PO-2027-00002', 'PO-2027-00003'])
  })

  it('starts again each year', async () => {
    await takeNumber()

    expect(await database.transact(() => numbers.next('PO', 2028))).toBe('PO-2028-00001')
  })
})

describe('Idempotency', () => {
  it('creates once when the same request arrives twice at the same time', async () => {
    const results = await Promise.all([
      idempotency.createOnce(REQUEST, () => numbers.next('PO', 2027)),
      idempotency.createOnce(REQUEST, () => numbers.next('PO', 2027)),
    ])

    expect(results).toEqual(['PO-2027-00001', 'PO-2027-00001'])
  })

  it('refuses the same key with another body', async () => {
    await idempotency.createOnce(REQUEST, () => Promise.resolve('d1'))

    const reused = idempotency.createOnce({ ...REQUEST, fingerprint: 'body-b' }, () => Promise.resolve('d2'))

    await expect(reused).rejects.toThrow('idempotency_key_reused')
  })

  it('leaves no trace when the creation fails', async () => {
    const failing = idempotency.createOnce(REQUEST, async () => {
      await numbers.next('PO', 2027)
      throw new Error('stopped')
    })

    await expect(failing).rejects.toThrow('stopped')
    expect(await database.sequences.count()).toBe(0)
    expect(await database.idempotency.count()).toBe(0)
  })
})

describe('DocumentHistory', () => {
  it('lists the entries of one document in order', async () => {
    const history = new DocumentHistory(database, () => new Date('2027-01-04T02:00:00Z'))
    await history.record({ documentId: 'd1', actorId: 'u1', action: 'create' })
    await history.record({ documentId: 'd2', actorId: 'u1', action: 'create' })
    await history.record({ documentId: 'd1', actorId: 'u2', action: 'reject', reason: 'Too expensive' })

    const entries = await history.list('d1')

    expect(entries.map(({ action, reason }) => [action, reason])).toEqual([
      ['create', undefined],
      ['reject', 'Too expensive'],
    ])
  })
})

describe('assertCurrentVersion', () => {
  it('refuses a stale version', () => {
    expect(() => {
      assertCurrentVersion(3, 2)
    }).toThrow('version_conflict')
  })
})
