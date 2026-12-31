import { describe, expect, it, vi } from 'vitest'

import { DomainError } from '#kernel/domain-error.ts'
import { toProblemResponse } from '#mock-api/http/problem.ts'

describe('toProblemResponse', () => {
  it('keeps the code and details of a refused rule', async () => {
    const response = toProblemResponse(new DomainError('version_conflict', { current: 3 }))

    expect(response.status).toBe(409)
    expect(response.headers.get('Content-Type')).toBe('application/problem+json')
    expect(await response.json()).toMatchObject({ code: 'version_conflict', details: { current: 3 } })
  })

  it('logs an unexpected error and hides its message', async () => {
    const log = vi.spyOn(console, 'error').mockReturnValue()

    const response = toProblemResponse(new Error('secret detail'))

    expect(response.status).toBe(500)
    expect(await response.text()).not.toContain('secret detail')
    expect(log).toHaveBeenCalledOnce()
    log.mockRestore()
  })
})
