<script setup lang="ts" generic="Option extends { readonly id: string }">
import { refDebounced } from '@vueuse/core'
import { ref, watch } from 'vue'

import {
  Combobox,
  ComboboxAnchor,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxViewport,
} from '@/shared/ui/combobox'

defineProps<{ label: string; emptyText: string; options: readonly Option[] }>()
const emit = defineEmits<{ search: [text: string]; pick: [option: Option] }>()
defineSlots<{ default: (props: { option: Option }) => unknown }>()

const TYPING_PAUSE_MS = 300

const text = ref('')
const searchedText = refDebounced(text, TYPING_PAUSE_MS)

function pick(event: Event, option: Option): void {
  event.preventDefault()
  text.value = ''
  emit('pick', option)
}

watch(searchedText, (searched) => {
  emit('search', searched.trim())
})
</script>

<template>
  <Combobox ignore-filter open-on-click :reset-search-term-on-blur="false">
    <ComboboxAnchor class="w-full rounded-md border border-input bg-card [&>div]:border-b-0">
      <ComboboxInput v-model="text" autocomplete="off" :aria-label="label" :placeholder="label" />
    </ComboboxAnchor>
    <ComboboxList align="start" class="w-(--reka-combobox-trigger-width)">
      <ComboboxViewport class="max-h-72 overflow-y-auto p-1">
        <p v-if="options.length === 0" class="px-2 py-3 text-sm text-muted-foreground">{{ emptyText }}</p>
        <ComboboxItem
          v-for="option in options"
          :key="option.id"
          :value="option.id"
          @select="pick($event, option)"
        >
          <slot :option="option" />
        </ComboboxItem>
      </ComboboxViewport>
    </ComboboxList>
  </Combobox>
</template>
