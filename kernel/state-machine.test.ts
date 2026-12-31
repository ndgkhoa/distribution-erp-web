import { describe, expect, it } from 'vitest'

import type { Transitions } from '#kernel/state-machine.ts'
import { assertTransition } from '#kernel/state-machine.ts'

type ReceiptStatus = 'draft' | 'posted' | 'cancelled'

const TRANSITIONS: Transitions<ReceiptStatus> = { draft: ['posted'], posted: ['cancelled'], cancelled: [] }

describe('assertTransition', () => {
  it('accepts a transition listed in the table', () => {
    expect(() => {
      assertTransition(TRANSITIONS, 'draft', 'posted')
    }).not.toThrow()
  })

  it('refuses a transition missing from the table', () => {
    expect(() => {
      assertTransition(TRANSITIONS, 'cancelled', 'posted')
    }).toThrow('invalid_state')
  })
})
