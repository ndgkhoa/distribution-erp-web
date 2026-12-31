<script setup lang="ts">
import { Search } from '@lucide/vue'
import { useDebounceFn } from '@vueuse/core'
import { ref, watch } from 'vue'

import { Input } from '@/shared/ui/input'

const props = defineProps<{ text: string; label: string }>()

const emit = defineEmits<{ search: [text: string] }>()

const TYPING_PAUSE_MS = 300

const draft = ref(props.text)
const searched = ref(props.text)
const searchAfterPause = useDebounceFn(() => {
  if (draft.value === searched.value) return
  searched.value = draft.value
  emit('search', draft.value)
}, TYPING_PAUSE_MS)

watch(
  () => props.text,
  (text) => {
    if (text === searched.value) return
    searched.value = text
    draft.value = text
  },
)
</script>

<template>
  <div class="relative">
    <Search
      aria-hidden="true"
      class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
    />
    <Input
      v-model="draft"
      type="search"
      class="bg-card pl-9"
      :aria-label="label"
      :placeholder="label"
      @update:model-value="searchAfterPause"
    />
  </div>
</template>
