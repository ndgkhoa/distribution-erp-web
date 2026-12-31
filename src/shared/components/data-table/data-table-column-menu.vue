<script setup lang="ts">
import { Columns3 } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

defineProps<{
  columns: readonly { readonly id: string; readonly label: string; readonly isVisible: boolean }[]
}>()
defineEmits<{ toggle: [id: string] }>()

const { t } = useI18n()
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button variant="outline" type="button" class="bg-card">
        <Columns3 aria-hidden="true" />
        {{ t('list.columns') }}
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuCheckboxItem
        v-for="column in columns"
        :key="column.id"
        :model-value="column.isVisible"
        @select.prevent
        @update:model-value="$emit('toggle', column.id)"
      >
        {{ column.label }}
      </DropdownMenuCheckboxItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
