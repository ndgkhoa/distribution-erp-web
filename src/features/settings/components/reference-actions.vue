<script setup lang="ts">
import { CircleOff, Pencil, RotateCcw, Trash2 } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Reference } from '@/features/settings/composables/use-reference-list'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import RowActions from '@/shared/components/row-actions.vue'
import { DropdownMenuItem } from '@/shared/ui/dropdown-menu'

const props = defineProps<{ record: Reference; confirmsDeactivation: boolean }>()
const emit = defineEmits<{ edit: []; changeActive: [isActive: boolean]; delete: [] }>()

const { t } = useI18n()
const isDeactivationOpen = ref(false)
const isDeletionOpen = ref(false)

function deactivate(): void {
  if (props.confirmsDeactivation) isDeactivationOpen.value = true
  else emit('changeActive', false)
}
</script>

<template>
  <RowActions v-slot="{ afterClose }" :name="record.name">
    <DropdownMenuItem @select="afterClose(() => $emit('edit'))">
      <Pencil aria-hidden="true" />
      {{ t('settings.rename') }}
    </DropdownMenuItem>
    <DropdownMenuItem v-if="record.is_active" @select="afterClose(deactivate)">
      <CircleOff aria-hidden="true" />
      {{ t('settings.deactivate') }}
    </DropdownMenuItem>
    <DropdownMenuItem v-else @select="afterClose(() => $emit('changeActive', true))">
      <RotateCcw aria-hidden="true" />
      {{ t('settings.activate') }}
    </DropdownMenuItem>
    <DropdownMenuItem variant="destructive" @select="afterClose(() => (isDeletionOpen = true))">
      <Trash2 aria-hidden="true" />
      {{ t('delete') }}
    </DropdownMenuItem>
  </RowActions>
  <ConfirmDialog
    v-model:open="isDeactivationOpen"
    :title="t('settings.deactivateTitle', { name: record.name })"
    :description="t('settings.deactivateEffect')"
    :confirm-label="t('settings.deactivate')"
    @confirm="$emit('changeActive', false)"
  />
  <ConfirmDialog
    v-model:open="isDeletionOpen"
    is-destructive
    :title="t('settings.deleteTitle', { name: record.name })"
    :description="t('settings.deleteEffect')"
    :confirm-label="t('delete')"
    @confirm="$emit('delete')"
  />
</template>
