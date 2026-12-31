import { DomainError } from '#kernel/domain-error.ts'

export type Transitions<S extends string> = Readonly<Record<S, readonly S[]>>

export function assertTransition<S extends string>(transitions: Transitions<S>, from: S, to: S): void {
  if (!transitions[from].includes(to)) throw new DomainError('invalid_state', { from, to })
}
