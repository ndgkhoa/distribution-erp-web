import type { Ref } from 'vue'
import { shallowRef, watchEffect } from 'vue'

interface LoadingSource<T> {
  readonly data: Ref<T | undefined>
  readonly isFetching: Ref<boolean>
}

export function useFirstLoaded<T>({ data, isFetching }: LoadingSource<T>): Readonly<Ref<T | undefined>> {
  const first = shallowRef<T>()

  watchEffect(() => {
    if (!isFetching.value) first.value ??= data.value
  })

  return first
}
