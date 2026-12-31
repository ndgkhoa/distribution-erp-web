import { describe, expect, it } from 'vitest'

import { TestApi } from '#mock-api/testing/test-api.ts'

describe('an endpoint that does not exist', () => {
  it('answers 404 and names the endpoint', async () => {
    const api = await TestApi.start()

    const response = await api.send('GET', '/v1/nothing')

    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({
      code: 'not_found',
      details: { endpoint: 'GET /v1/nothing' },
    })
  })
})
