import { DomainError } from '#kernel/domain-error.ts'

export interface CsvColumn<Row> {
  readonly header: string
  readonly read: (row: Row) => string | number | null | undefined
}

interface CompletePage<Row> {
  readonly items: readonly Row[]
  readonly total: number
}

export const EXPORT_PAGE = { page: 1, page_size: 10_000 } as const

const BYTE_ORDER_MARK = '\uFEFF'
const LINE_END = '\r\n'
const ONLY_DIGITS = /^\d+$/
const FORMULA_START = /^[=+\-@\t\r]/
const NEEDS_QUOTES = /[",\r\n]/

export function toCsvResponse<Row>(
  name: string,
  columns: readonly CsvColumn<Row>[],
  { items, total }: CompletePage<Row>,
): Response {
  if (total > items.length) throw new DomainError('export_too_large', { limit: EXPORT_PAGE.page_size })

  return new Response(BYTE_ORDER_MARK + toCsv(columns, items), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}.csv"`,
    },
  })
}

function toCsv<Row>(columns: readonly CsvColumn<Row>[], rows: readonly Row[]): string {
  const visible = columns.filter(
    ({ read }) => rows.length === 0 || rows.some((row) => read(row) !== undefined),
  )
  const lines = [
    visible.map(({ header }) => header),
    ...rows.map((row) => visible.map(({ read }) => read(row))),
  ]
  return lines.map((cells) => cells.map(toCell).join(',') + LINE_END).join('')
}

function toCell(value: string | number | null | undefined): string {
  if (typeof value !== 'string') return String(value ?? '')
  const text = toInertText(value)
  return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function toInertText(text: string): string {
  if (ONLY_DIGITS.test(text)) return `="${text}"`
  return FORMULA_START.test(text) ? `'${text}` : text
}
