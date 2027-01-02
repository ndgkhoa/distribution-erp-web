import type { ComputedRef, MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'
import type { z } from 'zod'

import { useFieldError } from '@/shared/composables/use-field-error'

interface CheckedForm {
  readonly schema: z.ZodType
  readonly values: MaybeRefOrGetter<unknown>
  readonly wasSubmitted: MaybeRefOrGetter<boolean>
}

interface AllocationErrors {
  readonly rowErrors: ComputedRef<ReadonlyMap<number, string>>
  readonly sumError: ComputedRef<string | undefined>
}

export function useAllocationErrors({ schema, values, wasSubmitted }: CheckedForm): AllocationErrors {
  const { toFieldError } = useFieldError()
  const issues = computed(() => {
    const found = toValue(wasSubmitted) ? schema.safeParse(toValue(values)).error?.issues : []
    return (found ?? []).filter(({ path }) => path[0] === 'allocations')
  })
  const rowErrors = computed(
    () =>
      new Map(
        issues.value.flatMap((issue) => {
          const [, index] = issue.path
          const message = toFieldError([issue])
          return typeof index === 'number' && message ? [[index, message] as const] : []
        }),
      ),
  )
  const sumError = computed(() => {
    const issue = issues.value.find(({ path }) => path.length === 1)
    return issue && toFieldError([issue])
  })

  return { rowErrors, sumError }
}
