import type { ComputedRef, MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'
import type { z } from 'zod'

import { useFieldError } from '@/shared/composables/use-field-error'

interface OrderLineInput<Values> {
  readonly schema: z.ZodType<unknown, Values>
  readonly values: MaybeRefOrGetter<Values>
  readonly wasSubmitted: MaybeRefOrGetter<boolean>
  readonly error: MaybeRefOrGetter<unknown>
}

interface OrderLineErrors {
  readonly invalidFields: ComputedRef<ReadonlyMap<number, ReadonlySet<string>>>
  readonly lineErrors: ComputedRef<ReadonlyMap<number, string>>
}

const API_FIELDS = ['product_id', 'unit_id', 'discount_percent'] as const

export function useOrderLineErrors<Values extends { readonly lines: readonly unknown[] }>({
  schema,
  values,
  wasSubmitted,
  error,
}: OrderLineInput<Values>): OrderLineErrors {
  const { toApiFieldError } = useFieldError()

  const invalidFields = computed(() => {
    const fields = new Map<number, Set<string>>()
    if (!toValue(wasSubmitted)) return fields
    for (const { path } of schema.safeParse(toValue(values)).error?.issues ?? []) {
      const [, index, field] = path
      if (typeof index === 'number') fields.set(index, (fields.get(index) ?? new Set()).add(String(field)))
    }
    return fields
  })
  const lineErrors = computed(
    () =>
      new Map(
        toValue(values).lines.flatMap((_, index) => {
          const messages = API_FIELDS.map((field) =>
            toApiFieldError(toValue(error), `lines[${index}].${field}`),
          )
          const message = messages.find(Boolean)
          return message ? [[index, message] as const] : []
        }),
      ),
  )

  return { invalidFields, lineErrors }
}
