import { describe, expect, it } from 'vitest'

import type { CsvColumn } from '#mock-api/http/csv-file.ts'
import { EXPORT_PAGE, toCsvResponse } from '#mock-api/http/csv-file.ts'

interface Row {
  readonly name: string
  readonly amount?: number | null
}

const COLUMNS: readonly CsvColumn<Row>[] = [
  { header: 'Tên', read: ({ name }) => name },
  { header: 'Số tiền', read: ({ amount }) => amount },
]

async function readLines(items: readonly Row[]): Promise<string[]> {
  const text = await toCsvResponse('rows', COLUMNS, { items, total: items.length }).text()
  return text.split('\r\n').slice(0, -1)
}

describe('toCsvResponse', () => {
  it('starts with a byte order mark, so that Excel reads Vietnamese', async () => {
    const bytes = await toCsvResponse('rows', COLUMNS, { items: [], total: 0 }).bytes()

    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
    expect(new TextDecoder().decode(bytes)).toBe('Tên,Số tiền\r\n')
  })

  it.each(['=1+1', '+84903', '-2', '@SUM(A1)', '\tx'])('makes %j plain text', async (name) => {
    expect((await readLines([{ name, amount: -5 }]))[1]).toBe(`'${name},-5`)
  })

  it('keeps every digit of codes and phone numbers', async () => {
    expect((await readLines([{ name: '0312345678', amount: 1 }]))[1]).toBe('"=""0312345678""",1')
  })

  it('quotes commas, quotes and line breaks', async () => {
    const text = await toCsvResponse('rows', COLUMNS, {
      items: [{ name: 'Phở "Bà Tư", quận 3\ntầng 2', amount: null }],
      total: 1,
    }).text()

    expect(text).toBe('Tên,Số tiền\r\n"Phở ""Bà Tư"", quận 3\ntầng 2",\r\n')
  })

  it('leaves out a column that has a value for nobody', async () => {
    expect(await readLines([{ name: 'A' }, { name: 'B' }])).toEqual(['Tên', 'A', 'B'])
  })

  it('refuses a list that does not fit', () => {
    expect(() =>
      toCsvResponse('rows', COLUMNS, { items: [{ name: 'A' }], total: EXPORT_PAGE.page_size + 1 }),
    ).toThrow('export_too_large')
  })
})
