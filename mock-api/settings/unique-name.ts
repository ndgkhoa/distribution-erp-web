import { ValidationError } from '#mock-api/http/problem.ts'

interface NamedRecord {
  readonly id: string
  readonly name: string
}

export function requireUniqueName(records: readonly NamedRecord[], candidate: NamedRecord): void {
  const isTaken = records.some(({ id, name }) => id !== candidate.id && toKey(name) === toKey(candidate.name))
  if (isTaken) throw new ValidationError([{ field: 'name', code: 'already_used' }])
}

function toKey(name: string): string {
  return name.normalize('NFC').toLocaleLowerCase('vi')
}
