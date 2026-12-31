import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { setAccessToken } from '@/shared/api/access-token'
import { configureApiClient } from '@/shared/api/api-client'
import { getMe } from '@/shared/api/generated/sdk.gen'

const onSessionExpired = vi.fn()
const answerRefresh = vi.fn<() => Response>()
const receiveMe = vi.fn()

const server = setupServer(
  http.get('/v1/me', ({ request }) => {
    const authorization = request.headers.get('Authorization')
    receiveMe(authorization)
    return authorization === 'Bearer fresh'
      ? HttpResponse.json({ id: 'u1' })
      : HttpResponse.json({}, { status: 401 })
  }),
  http.post('/v1/sessions/refresh', () => answerRefresh()),
)

beforeAll(() => {
  const locks = { request: async (_name: string, work: () => Promise<unknown>) => work() }
  Object.defineProperty(navigator, 'locks', { value: locks, configurable: true })
  server.listen()
  configureApiClient(onSessionExpired)
})

beforeEach(() => {
  onSessionExpired.mockReset()
  answerRefresh.mockReset()
  receiveMe.mockReset()
  setAccessToken('stale')
})

afterAll(() => {
  server.close()
})

describe('authorized fetch', () => {
  it('renews once for many refused requests and repeats them all', async () => {
    answerRefresh.mockImplementation(() =>
      HttpResponse.json({ access_token: 'fresh', token_type: 'Bearer', expires_in: 900 }),
    )

    const results = await Promise.all(Array.from({ length: 10 }, () => getMe()))

    expect(results.map(({ response }) => response?.status)).toEqual(Array.from({ length: 10 }, () => 200))
    expect(answerRefresh).toHaveBeenCalledOnce()
  })

  it('gets a token first when the page has none, so no request is refused', async () => {
    setAccessToken(undefined)
    answerRefresh.mockImplementation(() =>
      HttpResponse.json({ access_token: 'fresh', token_type: 'Bearer', expires_in: 900 }),
    )

    await Promise.all([getMe(), getMe()])

    expect(answerRefresh).toHaveBeenCalledOnce()
    expect(receiveMe.mock.calls).toEqual([['Bearer fresh'], ['Bearer fresh']])
  })

  it('asks for a token only once when nobody is signed in', async () => {
    setAccessToken(undefined)
    answerRefresh.mockImplementation(() => HttpResponse.json({}, { status: 401 }))

    const { response } = await getMe()

    expect(response?.status).toBe(401)
    expect(answerRefresh).toHaveBeenCalledOnce()
  })

  it('reports an expired session once', async () => {
    answerRefresh.mockImplementation(() => HttpResponse.json({}, { status: 401 }))

    const results = await Promise.all([getMe(), getMe()])

    expect(results.map(({ response }) => response?.status)).toEqual([401, 401])
    expect(onSessionExpired).toHaveBeenCalledOnce()
  })

  it('keeps the session when the refresh cannot reach the server', async () => {
    answerRefresh.mockImplementation(() => HttpResponse.error())

    await getMe()

    expect(onSessionExpired).not.toHaveBeenCalled()
  })
})
