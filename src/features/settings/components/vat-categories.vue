<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import VatRateForm from '@/features/settings/components/vat-rate-form.vue'
import VatRateTable from '@/features/settings/components/vat-rate-table.vue'
import { useVatCategories } from '@/features/settings/composables/use-vat-categories'
import type { AddVatRateRequest, VatCategory, VatRate } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import FormDialog from '@/shared/components/form-dialog.vue'
import QueryState from '@/shared/components/query-state.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const {
  list: { data: categories, isPending, error, refetch },
  addition,
  endChange,
  deletion,
} = useVatCategories()
const { isPending: isAdding, error: additionError } = addition
const { isPending: isChangingEnd, error: endChangeError } = endChange
const editedCategory = ref<VatCategory>()
const editedRate = ref<VatRate>()
const deletedRate = ref<VatRate>()
const isDeleteOpen = computed({
  get: () => Boolean(deletedRate.value),
  set: () => {
    deletedRate.value = undefined
  },
})

function openForm(category: VatCategory, rate?: VatRate): void {
  addition.reset()
  endChange.reset()
  editedCategory.value = category
  editedRate.value = rate
}

function closeForm(): void {
  editedCategory.value = undefined
}

function finish(): void {
  closeForm()
  toast.success(t('settings.vat.saved'))
}

function save(category: VatCategory, request: AddVatRateRequest): void {
  const rate = editedRate.value
  if (rate) endChange.mutate({ rateId: rate.id, validTo: request.valid_to }, { onSuccess: finish })
  else addition.mutate({ categoryId: category.id, rate: request }, { onSuccess: finish })
}

function deleteRate(): void {
  if (!deletedRate.value) return
  deletion.mutate(deletedRate.value.id, {
    onSuccess: finish,
    onError: (failure) => {
      toast.error(toMessage(failure))
    },
  })
}
</script>

<template>
  <section class="grid grid-cols-1 gap-4">
    <p class="text-sm text-muted-foreground">{{ t('settings.vat.description') }}</p>
    <QueryState :is-loading="isPending" :error="error" @retry="refetch">
      <div
        v-for="category in categories"
        :key="category.id"
        class="overflow-hidden rounded-lg border bg-card"
      >
        <div class="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/50 py-2 pr-2 pl-4">
          <h2 class="text-sm font-semibold">{{ category.name }}</h2>
          <Button
            variant="outline"
            size="sm"
            type="button"
            :aria-label="t('settings.vat.addTo', { name: category.name })"
            @click="openForm(category)"
          >
            <Plus aria-hidden="true" />
            {{ t('settings.vat.add') }}
          </Button>
        </div>
        <VatRateTable
          :category="category"
          @change-end="openForm(category, $event)"
          @delete="deletedRate = $event"
        />
      </div>
    </QueryState>
    <FormDialog
      v-if="editedCategory"
      :title="t(editedRate ? 'settings.vat.changeEnd' : 'settings.vat.add')"
      :description="editedCategory.name"
      @close="closeForm"
    >
      <VatRateForm
        :rate="editedRate"
        :is-saving="isAdding || isChangingEnd"
        :error="editedRate ? endChangeError : additionError"
        @save="save(editedCategory, $event)"
        @cancel="closeForm"
      />
    </FormDialog>
    <ConfirmDialog
      v-model:open="isDeleteOpen"
      is-destructive
      :title="t('settings.vat.deleteTitle')"
      :description="t('settings.vat.deleteEffect')"
      :confirm-label="t('settings.vat.delete')"
      @confirm="deleteRate"
    />
  </section>
</template>
