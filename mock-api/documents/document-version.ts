import { DomainError } from '#kernel/domain-error.ts'

export interface DocumentCommand {
  readonly id: string
  readonly version: number
  readonly reason?: string
}

export function assertCurrentVersion(currentVersion: number, givenVersion: number): void {
  if (currentVersion !== givenVersion) throw new DomainError('version_conflict', { current: currentVersion })
}
