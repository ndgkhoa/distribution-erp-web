import type { z } from 'zod'

import { toSearchText } from '#kernel/search-text.ts'
import type { zListPartnersQuery } from '#mock-api/generated/zod.gen.ts'
import type { PartnerRecord } from '#mock-api/partners/partner-record.ts'

export type PartnerQuery = z.output<typeof zListPartnersQuery>
type Comparison = (a: PartnerRecord, b: PartnerRecord) => number

const COLLATOR = new Intl.Collator('vi', { numeric: true })

const COMPARISONS = {
  name: (a, b) => COLLATOR.compare(a.name, b.name),
  '-name': (a, b) => COLLATOR.compare(b.name, a.name),
} as const satisfies Record<PartnerQuery['sort'], Comparison>

export function searchPartners(partners: readonly PartnerRecord[], query: PartnerQuery): PartnerRecord[] {
  return partners.filter((partner) => isMatch(partner, query)).toSorted(COMPARISONS[query.sort])
}

function isMatch(partner: PartnerRecord, { q = '', role, status }: PartnerQuery): boolean {
  const searchText = toSearchText(`${partner.name} ${partner.taxCode ?? ''} ${partner.phone ?? ''}`)
  return (
    searchText.includes(toSearchText(q)) &&
    (!role || partner.roles.includes(role)) &&
    (!status || partner.isActive === (status === 'active'))
  )
}
