import { describe, expect, it } from 'vitest'
import { nextTick, ref, shallowRef } from 'vue'

import { useFirstLoaded } from '@/shared/composables/use-first-loaded'

describe('useFirstLoaded', () => {
  it('keeps the first value when a newer one is loaded', async () => {
    const data = shallowRef<{ version: number }>()
    const first = useFirstLoaded({ data, isFetching: ref(false) })
    expect(first.value).toBeUndefined()

    data.value = { version: 1 }
    await nextTick()
    data.value = { version: 2 }
    await nextTick()

    expect(first.value).toEqual({ version: 1 })
  })

  it('waits for the newest value instead of taking a cached one', async () => {
    const data = shallowRef({ version: 1 })
    const isFetching = ref(true)
    const first = useFirstLoaded({ data, isFetching })
    expect(first.value).toBeUndefined()

    data.value = { version: 2 }
    isFetching.value = false
    await nextTick()

    expect(first.value).toEqual({ version: 2 })
  })
})
