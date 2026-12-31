<script setup lang="ts">
import { Ellipsis } from '@lucide/vue'
import { unrefElement } from '@vueuse/core'
import { useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'

type Action = () => void

defineProps<{ name: string; isInHeader?: boolean }>()
defineSlots<{ default: (props: { afterClose: (action: Action) => void }) => unknown }>()

const { t } = useI18n()
const trigger = useTemplateRef('trigger')
let chosenAction: Action | undefined

function afterClose(action: Action): void {
  chosenAction = action
}

function runChosenAction(event: Event): void {
  if (!chosenAction) return
  const action = chosenAction
  chosenAction = undefined
  event.preventDefault()
  unrefElement(trigger)?.focus()
  action()
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        ref="trigger"
        :variant="isInHeader ? 'outline' : 'ghost'"
        size="icon"
        type="button"
        :aria-label="t('list.actionsFor', { name })"
      >
        <Ellipsis aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" @close-auto-focus="runChosenAction">
      <slot :after-close="afterClose" />
    </DropdownMenuContent>
  </DropdownMenu>
</template>
