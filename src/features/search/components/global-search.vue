<script setup lang="ts">
import { Search } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import SearchPanel from '@/features/search/components/search-panel.vue'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui/dialog'

const SHORTCUT = navigator.userAgent.includes('Mac') ? '⌘K' : 'Ctrl K'

const { t } = useI18n()
const router = useRouter()
const isOpen = ref(false)

async function open(path: string): Promise<void> {
  isOpen.value = false
  await router.push(path)
}

useEventListener(document, 'keydown', (event) => {
  if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return
  event.preventDefault()
  isOpen.value = !isOpen.value
})
</script>

<template>
  <Button
    variant="outline"
    type="button"
    class="size-9 p-0 text-muted-foreground md:w-56 md:justify-start md:px-3"
    aria-keyshortcuts="Control+K Meta+K"
    @click="isOpen = true"
  >
    <Search aria-hidden="true" />
    <span class="sr-only font-normal md:not-sr-only">{{ t('search.label') }}</span>
    <kbd class="ml-auto hidden rounded-sm border bg-muted px-1.5 font-sans text-xs md:inline">
      {{ SHORTCUT }}
    </kbd>
  </Button>
  <Dialog v-model:open="isOpen">
    <DialogContent
      class="top-[12dvh] translate-y-0 grid-cols-1 gap-0 overflow-hidden bg-popover p-0 sm:max-w-xl"
    >
      <DialogTitle class="sr-only">{{ t('search.label') }}</DialogTitle>
      <DialogDescription class="sr-only">{{ t('search.hint') }}</DialogDescription>
      <SearchPanel @open="open" />
    </DialogContent>
  </Dialog>
</template>
