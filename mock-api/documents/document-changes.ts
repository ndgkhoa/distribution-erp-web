import type { HistoryChange } from '#mock-api/documents/document-history.ts'

type FieldValue = string | number | null

export function compareFields<Field extends string>(
  fields: readonly Field[],
  before: Readonly<Record<Field, FieldValue>>,
  after: Readonly<Record<Field, FieldValue>>,
): HistoryChange[] {
  return fields.flatMap((field) =>
    before[field] === after[field] ? [] : [{ field, from: before[field], to: after[field] }],
  )
}

export function compareLines(
  before: ReadonlyMap<string, FieldValue>,
  after: ReadonlyMap<string, FieldValue>,
  attribute?: HistoryChange['attribute'],
): HistoryChange[] {
  return [...new Set([...before.keys(), ...after.keys()])].flatMap((productId) => {
    const from = before.get(productId) ?? null
    const to = after.get(productId) ?? null
    return from === to ? [] : [{ field: productId, ...(attribute && { attribute }), from, to }]
  })
}
