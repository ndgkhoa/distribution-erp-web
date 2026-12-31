import type { HistoryRecord } from '#mock-api/documents/document-history.ts'
import type { DocumentHistoryEntry } from '#mock-api/generated/types.gen.ts'

interface HistoryNames {
  readonly users: ReadonlyMap<string, string>
  readonly fields: ReadonlyMap<string, string>
}

export function toHistoryEntries(
  history: readonly HistoryRecord[],
  { users, fields }: HistoryNames,
): DocumentHistoryEntry[] {
  return history.map(({ id, at, actorId, action, reason, changes }) => ({
    id: String(id),
    at,
    actor: { id: actorId, name: users.get(actorId) ?? '' },
    action,
    reason: reason ?? null,
    changes: (changes ?? []).map(({ field, from, to }) => ({
      field: fields.get(field) ?? field,
      from: toText(from),
      to: toText(to),
    })),
  }))
}

function toText(value: string | number | null): string | null {
  return value === null ? null : String(value)
}
