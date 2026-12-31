import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { refDebounced } from '@vueuse/core'
import type { ComputedRef, Ref } from 'vue'
import { computed } from 'vue'

import { searchOptions } from '@/shared/api/generated/@tanstack/vue-query.gen'
import type { SearchHit } from '@/shared/api/generated/types.gen'

interface Search {
  readonly hits: ComputedRef<SearchHit[] | undefined>
  readonly isSearching: ComputedRef<boolean>
  readonly error: Ref<unknown>
}

const TYPING_PAUSE_MS = 300
const MIN_LETTERS = 2

export function useSearch(text: Ref<string>): Search {
  const typed = computed(() => text.value.trim())
  const searched = refDebounced(typed, TYPING_PAUSE_MS)
  const isLongEnough = computed(() => typed.value.length >= MIN_LETTERS)
  const found = useQuery(
    computed(() => ({
      ...searchOptions({ query: { q: searched.value } }),
      enabled: searched.value.length >= MIN_LETTERS,
      placeholderData: keepPreviousData,
      staleTime: 0,
    })),
  )

  return {
    hits: computed(() => (isLongEnough.value ? found.data.value : undefined)),
    isSearching: computed(
      () => isLongEnough.value && (typed.value !== searched.value || found.isFetching.value),
    ),
    error: found.error,
  }
}
