import type { ComputedRef } from 'vue'
import { computed } from 'vue'
import type { LocationQuery } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'
import type { z } from 'zod'

const INTEGER_PARAMETERS: readonly string[] = ['page', 'page_size']
const NOT_FILTERS: readonly string[] = [...INTEGER_PARAMETERS, 'sort']

type Changes<Query> = Partial<Record<keyof Query, string | number | undefined>>

interface ListQuery<Query> {
  readonly query: ComputedRef<Query>
  readonly hasFilters: ComputedRef<boolean>
  readonly change: (changes: Changes<Query>) => Promise<void>
  readonly search: (text: string) => Promise<void>
  readonly clearFilters: () => Promise<void>
}

export function useListQuery<Query extends object>(schema: z.ZodType<Query>): ListQuery<Query> {
  const route = useRoute()
  const router = useRouter()
  const listPath = route.path
  const query = computed<Query>((previous) =>
    previous && route.path !== listPath ? previous : parse(route.query),
  )
  const hasFilters = computed(() =>
    Object.entries(query.value).some(([name, value]) => Boolean(value) && !NOT_FILTERS.includes(name)),
  )

  function parse(parameters: LocationQuery): Query {
    const input = Object.entries(parameters).map(([name, value]) => [
      name,
      INTEGER_PARAMETERS.includes(name) ? Number(value) : value,
    ])
    return schema.safeParse(Object.fromEntries(input)).data ?? schema.parse({})
  }

  async function change(changes: Changes<Query>): Promise<void> {
    await router.push({ query: { ...route.query, page: undefined, ...changes } })
  }

  async function search(text: string): Promise<void> {
    await router.replace({ query: { ...route.query, page: undefined, q: text || undefined } })
  }

  async function clearFilters(): Promise<void> {
    const kept = Object.entries(route.query).filter(([name]) => name === 'sort' || name === 'page_size')
    await router.push({ query: Object.fromEntries(kept) })
  }

  return { query, hasFilters, change, search, clearFilters }
}
