import type { Partner } from '#mock-api/generated/types.gen.ts'
import type { CsvColumn } from '#mock-api/http/csv-file.ts'

const KINDS = { company: 'Công ty', branch: 'Chi nhánh', individual: 'Hộ kinh doanh, cá nhân' } as const
const ROLES = { customer: 'Khách hàng', supplier: 'Nhà cung cấp' } as const
const STATUSES = { active: 'Đang giao dịch', inactive: 'Ngừng giao dịch' } as const

export const PARTNER_COLUMNS: readonly CsvColumn<Partner>[] = [
  { header: 'Tên đối tác', read: ({ name }) => name },
  { header: 'Loại', read: ({ kind }) => KINDS[kind] },
  { header: 'Vai trò', read: ({ roles }) => roles.map((role) => ROLES[role]).join(', ') },
  { header: 'Mã số thuế', read: ({ tax_code }) => tax_code },
  { header: 'Điện thoại', read: ({ phone }) => phone },
  { header: 'Email', read: ({ email }) => email },
  { header: 'Địa chỉ xuất hóa đơn', read: ({ billing_address }) => billing_address },
  { header: 'Hạn thanh toán (ngày)', read: ({ payment_terms_days }) => payment_terms_days },
  {
    header: 'Hạn mức nợ',
    read: ({ roles, credit_limit }) =>
      roles.includes('customer') ? (credit_limit ?? 'Không giới hạn') : null,
  },
  { header: 'Trạng thái', read: ({ status }) => STATUSES[status] },
]
