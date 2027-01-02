import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import type { DocumentHistoryEntry } from '#mock-api/generated/types.gen.ts'

interface HistoryNames {
  readonly names: ReadonlyMap<string, string>
  readonly fields: ReadonlyMap<string, string>
}

export function toHistoryEntries(
  history: readonly HistoryRecord[],
  { names, fields }: HistoryNames,
): DocumentHistoryEntry[] {
  return history.map(({ id, at, actorId, action, reason, changes }) => ({
    id: String(id),
    at,
    actor: { id: actorId, name: names.get(actorId) ?? '' },
    action,
    reason: reason ?? null,
    changes: (changes ?? []).map(({ field, attribute, from, to }) => ({
      field: fields.get(field) ?? field,
      ...(attribute && { attribute }),
      from: toText(from, names),
      to: toText(to, names),
    })),
  }))
}

function toText(value: string | number | null, names: ReadonlyMap<string, string>): string | null {
  if (value === null) return null
  return names.get(String(value)) ?? String(value)
}
