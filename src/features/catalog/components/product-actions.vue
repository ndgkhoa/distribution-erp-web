<script setup lang="ts">
import { CircleOff, Pencil, RotateCcw, Trash2 } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import { useProductChanges } from '@/features/catalog/composables/use-product-changes'
import type { Product } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import RowActions from '@/shared/components/row-actions.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { DropdownMenuItem } from '@/shared/ui/dropdown-menu'

const props = defineProps<{ product: Product; isInHeader?: boolean }>()
const emit = defineEmits<{ deleted: [] }>()

const { t } = useI18n()
const router = useRouter()
const { toMessage } = useProblemMessage()
const {
  update: { mutate: updateProduct },
  deletion: { mutateAsync: deleteProduct },
} = useProductChanges()
const isDeletionOpen = ref(false)

function changeStatus(status: Product['status']): void {
  const { id, name } = props.product
  updateProduct(
    { id, changes: { status } },
    {
      onSuccess: () => {
        toast.success(t(`products.statusChanged.${status}`, { name }))
      },
      onError: showFailure,
    },
  )
}

async function deleteAndTell(): Promise<void> {
  const { id, name } = props.product
  try {
    await deleteProduct(id)
    toast.success(t('products.deleted', { name }))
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
  <RowActions v-slot="{ afterClose }" :name="product.name" :is-in-header="isInHeader">
    <DropdownMenuItem v-if="!isInHeader" @select="router.push(`/products/${product.id}/edit`)">
      <Pencil aria-hidden="true" />
      {{ t('products.edit') }}
    </DropdownMenuItem>
    <DropdownMenuItem v-if="product.status === 'selling'" @select="changeStatus('stopped')">
      <CircleOff aria-hidden="true" />
      {{ t('products.stop') }}
    </DropdownMenuItem>
    <DropdownMenuItem v-else @select="changeStatus('selling')">
      <RotateCcw aria-hidden="true" />
      {{ t('products.resume') }}
    </DropdownMenuItem>
    <DropdownMenuItem variant="destructive" @select="afterClose(() => (isDeletionOpen = true))">
      <Trash2 aria-hidden="true" />
      {{ t('delete') }}
    </DropdownMenuItem>
  </RowActions>
  <ConfirmDialog
    v-model:open="isDeletionOpen"
    is-destructive
    :title="t('products.deleteTitle', { name: product.name })"
    :description="t('products.deleteEffect')"
    :confirm-label="t('delete')"
    @confirm="deleteAndTell"
  />
</template>
