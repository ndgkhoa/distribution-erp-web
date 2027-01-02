import { toLocalDateTime } from '#kernel/local-date.ts'
import type { CustomerLedger } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

interface LedgerLine {
  readonly moment: string | null
  readonly document: string | null
  readonly text: string
  readonly increase: number | null
  readonly decrease: number | null
  readonly balance: number
}

const KINDS = {
  delivery: 'Xuất bán',
  delivery_cancelled: 'Hủy phiếu xuất',
  payment: 'Thu tiền',
  payment_cancelled: 'Hủy phiếu thu',
} as const

const NO_DOCUMENT = { moment: null, document: null } as const

export const LEDGER_COLUMNS: readonly CsvColumn<LedgerLine>[] = [
  { header: 'Thời điểm', read: ({ moment }) => moment },
  { header: 'Chứng từ', read: ({ document }) => document },
  { header: 'Diễn giải', read: ({ text }) => text },
  { header: 'Phát sinh tăng', read: ({ increase }) => increase },
  { header: 'Phát sinh giảm', read: ({ decrease }) => decrease },
  { header: 'Số dư', read: ({ balance }) => balance },
]

export function toLedgerLines({
  opening,
  increase,
  decrease,
  closing,
  entries,
}: CustomerLedger): LedgerLine[] {
  return [
    { ...NO_DOCUMENT, text: 'Số dư đầu kỳ', increase: null, decrease: null, balance: opening },
    ...entries.map((entry) => ({
      moment: toLocalDateTime(new Date(entry.at)),
      document: entry.document.name,
      text: KINDS[entry.kind],
      increase: entry.increase,
      decrease: entry.decrease,
      balance: entry.balance,
    })),
    { ...NO_DOCUMENT, text: 'Số dư cuối kỳ', increase, decrease, balance: closing },
  ]
}
