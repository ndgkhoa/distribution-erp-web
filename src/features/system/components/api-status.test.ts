import { VueQueryPlugin } from '@tanstack/vue-query'
import type { VueWrapper } from '@vue/test-utils'
import { mount } from '@vue/test-utils'
import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import ApiStatus from '@/features/system/components/api-status.vue'
import { configureApiClient } from '@/shared/api/api-client'
import { i18n } from '@/shared/i18n/i18n'
import { handlers } from '#mock-api/handlers.ts'

const server = setupServer(...handlers)

function mountApiStatus(): VueWrapper {
  return mount(ApiStatus, { global: { plugins: [i18n, VueQueryPlugin] } })
}

describe('ApiStatus', () => {
  beforeAll(() => {
    configureApiClient()
    server.listen()
  })
  afterEach(() => {
    server.resetHandlers()
  })
  afterAll(() => {
    server.close()
  })

  it('says the API is up when the health check answers', async () => {
    const wrapper = mountApiStatus()

    await vi.waitFor(() => {
      expect(wrapper.text()).toBe('API đang hoạt động')
    })
  })

  it('says the API cannot be reached when the health check fails', async () => {
    server.use(http.get('/v1/health', () => HttpResponse.error()))

    const wrapper = mountApiStatus()

    await vi.waitFor(() => {
      expect(wrapper.text()).toBe('Không kết nối được API')
    })
  })
})
