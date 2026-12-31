import { close } from '@sentry/vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'

import { startErrorMonitoring } from '@/app/error-monitoring'

const DSN = 'https://public@errors.example.com/1'

describe('startErrorMonitoring', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    window.history.replaceState({}, '', '/')
  })

  it('reports the error without the data on the screen when a component breaks', async () => {
    const send = vi.fn<typeof fetch>(() => Promise.resolve(new Response()))
    vi.stubGlobal('fetch', send)
    vi.spyOn(console, 'warn').mockReturnValue()
    window.history.replaceState({}, '', '/partners?search=Secret+Search')
    const brokenScreen = {
      props: ['customer'],
      setup(): never {
        throw new Error('The screen broke')
      },
    }
    const app = createApp(brokenScreen, { customer: 'Secret Customer' })
    startErrorMonitoring(app, DSN)

    expect(() => app.mount(document.createElement('div'))).toThrow('The screen broke')
    await close()

    const sent = send.mock.calls.map(([, request]) => JSON.stringify(request?.body)).join('\n')
    expect(sent).toContain('The screen broke')
    expect(sent).toContain('/partners')
    expect(sent).not.toMatch(/Secret/)
  })
})
