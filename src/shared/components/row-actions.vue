<script setup lang="ts">
import { Ellipsis } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'

defineProps<{ name: string }>()
defineSlots<{ default: () => unknown }>()

const { t } = useI18n()
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button variant="ghost" size="icon" type="button" :aria-label="t('list.actionsFor', { name })">
        <Ellipsis aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end"><slot /></DropdownMenuContent>
  </DropdownMenu>
</template>
