<script setup lang="ts">
import { CircleOff, Pencil, RotateCcw, Trash2 } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import { usePartnerChanges } from '@/features/partners/composables/use-partner-changes'
import type { Partner } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import RowActions from '@/shared/components/row-actions.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { DropdownMenuItem } from '@/shared/ui/dropdown-menu'

const props = defineProps<{ partner: Partner; isInHeader?: boolean }>()
const emit = defineEmits<{ deleted: [] }>()

const { t } = useI18n()
const router = useRouter()
const { toMessage } = useProblemMessage()
const {
  update: { mutate: updatePartner },
  deletion: { mutateAsync: deletePartner },
} = usePartnerChanges()
const isDeletionOpen = ref(false)

function changeStatus(status: Partner['status']): void {
  const { id, name } = props.partner
  updatePartner(
    { id, changes: { status } },
    {
      onSuccess: () => {
        toast.success(t(`partners.statusChanged.${status}`, { name }))
      },
      onError: showFailure,
    },
  )
}

async function deleteAndTell(): Promise<void> {
  const { id, name } = props.partner
  try {
    await deletePartner(id)
    toast.success(t('partners.deleted', { name }))
    emit('deleted')
  } catch (error) {
    showFailure(error)
  }
}

function showFailure(failure: unknown): void {
  toast.error(toMessage(failure))
}
</script>

<template>
  <RowActions v-slot="{ afterClose }" :name="partner.name" :is-in-header="isInHeader">
    <DropdownMenuItem v-if="!isInHeader" @select="router.push(`/partners/${partner.id}/edit`)">
      <Pencil aria-hidden="true" />
      {{ t('partners.edit') }}
    </DropdownMenuItem>
    <DropdownMenuItem v-if="partner.status === 'active'" @select="changeStatus('inactive')">
      <CircleOff aria-hidden="true" />
      {{ t('partners.stop') }}
    </DropdownMenuItem>
    <DropdownMenuItem v-else @select="changeStatus('active')">
      <RotateCcw aria-hidden="true" />
      {{ t('partners.resume') }}
    </DropdownMenuItem>
    <DropdownMenuItem variant="destructive" @select="afterClose(() => (isDeletionOpen = true))">
      <Trash2 aria-hidden="true" />
      {{ t('delete') }}
    </DropdownMenuItem>
  </RowActions>
  <ConfirmDialog
    v-model:open="isDeletionOpen"
    is-destructive
    :title="t('partners.deleteTitle', { name: partner.name })"
    :description="t('partners.deleteEffect')"
    :confirm-label="t('delete')"
    @confirm="deleteAndTell"
  />
</template>
