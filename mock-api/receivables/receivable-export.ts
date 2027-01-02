import type { CustomerReceivable } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

export const RECEIVABLE_COLUMNS: readonly CsvColumn<CustomerReceivable>[] = [
  { header: 'Khách hàng', read: ({ name }) => name },
  { header: 'Còn nợ', read: ({ owed }) => owed },
  { header: 'Chưa đến hạn', read: ({ not_due }) => not_due },
  { header: 'Quá hạn 1–30 ngày', read: ({ days_1_30 }) => days_1_30 },
  { header: 'Quá hạn 31–60 ngày', read: ({ days_31_60 }) => days_31_60 },
  { header: 'Quá hạn 61–90 ngày', read: ({ days_61_90 }) => days_61_90 },
  { header: 'Quá hạn trên 90 ngày', read: ({ over_90 }) => over_90 },
  { header: 'Trả trước', read: ({ prepaid }) => prepaid },
]
