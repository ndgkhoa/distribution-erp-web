<script setup lang="ts">
import { Check, Copy } from '@lucide/vue'
import { useClipboard } from '@vueuse/core'
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'

const props = defineProps<{ userName: string; password: string }>()
defineEmits<{ close: [] }>()

const { t } = useI18n()
const { copy, copied } = useClipboard()

async function copyPassword(): Promise<void> {
  await copy(props.password)
}
</script>

<template>
  <Dialog open @update:open="$emit('close')">
    <DialogContent class="sm:max-w-md" @interact-outside.prevent>
      <DialogHeader>
        <DialogTitle>{{ t('users.temporaryPassword.title', { name: userName }) }}</DialogTitle>
        <DialogDescription>{{ t('users.temporaryPassword.description') }}</DialogDescription>
      </DialogHeader>
      <div class="flex items-center justify-between gap-3 rounded-md border bg-muted/50 py-2 pr-2 pl-4">
        <code class="text-lg font-medium tracking-wide select-all">{{ password }}</code>
        <Button variant="outline" type="button" @click="copyPassword">
          <Check v-if="copied" aria-hidden="true" />
          <Copy v-else aria-hidden="true" />
          <span aria-live="polite">{{ t(copied ? 'copied' : 'copy') }}</span>
        </Button>
      </div>
      <DialogFooter>
        <Button type="button" @click="$emit('close')">{{ t('users.temporaryPassword.done') }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
