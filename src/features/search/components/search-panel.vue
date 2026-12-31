<script setup lang="ts">
import { LoaderCircle, Search } from '@lucide/vue'
import { ListboxContent, ListboxFilter, ListboxRoot } from 'reka-ui'
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import SearchResults from '@/features/search/components/search-results.vue'
import { useSearch } from '@/features/search/composables/use-search'
import { useProblemMessage } from '@/shared/composables/use-problem-message'

defineEmits<{ open: [path: string] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const text = ref('')
const { hits, isSearching, error } = useSearch(text)
const list = useTemplateRef('list')
const message = computed(() => {
  if (error.value) return toMessage(error.value)
  if (!hits.value) return isSearching.value ? t('search.searching') : t('search.hint')
  return hits.value.length === 0 && !isSearching.value ? t('search.nothing') : ''
})

watch(hits, async (found) => {
  const [first] = found ?? []
  if (!first) return
  await nextTick()
  list.value?.highlightItem(`${first.kind}/${first.id}`, { focus: false })
})
</script>

<template>
  <ListboxRoot ref="list" highlight-on-hover class="flex min-h-0 flex-col">
    <div class="flex h-12 items-center gap-2 border-b pr-12 pl-4">
      <component
        :is="isSearching ? LoaderCircle : Search"
        aria-hidden="true"
        class="size-4 shrink-0 text-muted-foreground"
        :class="isSearching && 'animate-spin'"
      />
      <ListboxFilter
        v-model="text"
        auto-focus
        autocomplete="off"
        maxlength="100"
        class="h-full w-full bg-transparent outline-none placeholder:text-muted-foreground md:text-sm"
        :aria-label="t('search.label')"
        :placeholder="t('search.placeholder')"
      />
    </div>
    <p role="status" class="px-4 text-sm text-muted-foreground" :class="message && 'py-6 text-center'">
      {{ message }}
    </p>
    <ListboxContent
      v-if="hits?.length"
      class="max-h-[60dvh] overflow-y-auto transition-opacity"
      :class="isSearching && 'opacity-60'"
      :aria-label="t('search.results')"
    >
      <SearchResults :hits="hits" @open="$emit('open', $event)" />
    </ListboxContent>
  </ListboxRoot>
</template>
