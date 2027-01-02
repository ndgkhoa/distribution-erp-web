import { describe, expect, it } from 'vitest'

import { ageDebts } from '#mock-api/receivables/debt-aging.ts'

const TODAY = '2027-04-30'

describe('ageDebts', () => {
  it.each([
    { dueOn: '2027-05-01', bucket: 'not_due', overdue: 0 },
    { dueOn: TODAY, bucket: 'not_due', overdue: 0 },
    { dueOn: '2027-04-29', bucket: 'days_1_30', overdue: 7 },
    { dueOn: '2027-03-31', bucket: 'days_1_30', overdue: 7 },
    { dueOn: '2027-03-30', bucket: 'days_31_60', overdue: 7 },
    { dueOn: '2027-03-01', bucket: 'days_31_60', overdue: 7 },
    { dueOn: '2027-02-28', bucket: 'days_61_90', overdue: 7 },
    { dueOn: '2027-01-30', bucket: 'days_61_90', overdue: 7 },
    { dueOn: '2027-01-29', bucket: 'over_90', overdue: 7 },
  ])('puts a debt due on $dueOn into $bucket', ({ dueOn, bucket, overdue }) => {
    const debt = { deliveryId: 'd1', number: 'DO-1', dueOn, amount: 10, paid: 3, open: 7 }
    const figures = ageDebts({ openDebts: [debt], prepaid: 2 }, TODAY)

    expect(figures).toMatchObject({ owed: 7, overdue, prepaid: 2, [bucket]: 7 })
    expect(
      figures.not_due + figures.days_1_30 + figures.days_31_60 + figures.days_61_90 + figures.over_90,
    ).toBe(7)
  })
})
