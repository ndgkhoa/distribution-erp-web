<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import ReferenceForm from '@/features/settings/components/reference-form.vue'
import type { Reference, ReferenceKind } from '@/features/settings/composables/use-reference-list'
import { useReferenceList } from '@/features/settings/composables/use-reference-list'
import type { CreateWarehouseRequest } from '@/shared/api/generated/types.gen'
import FormDialog from '@/shared/components/form-dialog.vue'
import QueryState from '@/shared/components/query-state.vue'
import StatusBadge from '@/shared/components/status-badge.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

const props = defineProps<{ kind: ReferenceKind }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const {
  list: { data: records, isPending, error, refetch },
  creation,
  update,
} = useReferenceList(props.kind)
const { mutate: create, isPending: isCreating, error: creationError } = creation
const { mutate: change, isPending: isChanging, error: changeError } = update
const isFormOpen = ref(false)
const editedRecord = ref<Reference>()
const hasCode = props.kind === 'warehouses'

function openForm(record?: Reference): void {
  creation.reset()
  update.reset()
  editedRecord.value = record
  isFormOpen.value = true
}

function finish({ name }: Reference): void {
  isFormOpen.value = false
  toast.success(t('settings.saved', { name }))
}

function save(request: CreateWarehouseRequest): void {
  const record = editedRecord.value
  if (record) change({ id: record.id, changes: { name: request.name } }, { onSuccess: finish })
  else create(request, { onSuccess: finish })
}

function toggleActive({ id, is_active }: Reference): void {
  change(
    { id, changes: { is_active: !is_active } },
    {
      onSuccess: finish,
      onError: (failure) => {
        toast.error(toMessage(failure))
      },
    },
  )
}
</script>

<template>
  <section class="grid grid-cols-1 gap-3">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-muted-foreground">{{ t(`settings.${kind}.description`) }}</p>
      <Button type="button" @click="openForm()">
        <Plus aria-hidden="true" />
        {{ t(`settings.${kind}.create`) }}
      </Button>
    </div>
    <QueryState :is-loading="isPending" :error="error" @retry="refetch">
      <div class="overflow-hidden rounded-lg border bg-card">
        <Table>
          <TableCaption class="sr-only">{{ t(`settings.tabs.${kind}`) }}</TableCaption>
          <TableHeader class="bg-muted/50">
            <TableRow class="hover:bg-transparent">
              <TableHead v-if="hasCode" class="w-28 px-4">{{ t('settings.code') }}</TableHead>
              <TableHead class="px-4">{{ t('settings.name') }}</TableHead>
              <TableHead class="px-4">{{ t('settings.status') }}</TableHead>
              <TableHead class="w-0 px-4">
                <span class="sr-only">{{ t('list.actions') }}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="record in records" :key="record.id">
              <TableCell v-if="hasCode" class="px-4 font-medium">{{ record.code }}</TableCell>
              <TableCell class="px-4">{{ record.name }}</TableCell>
              <TableCell class="px-4">
                <StatusBadge
                  :tone="record.is_active ? 'success' : 'neutral'"
                  :label="t(record.is_active ? 'settings.active' : 'settings.inactive')"
                />
              </TableCell>
              <TableCell class="px-4 py-1 text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  :aria-label="t('settings.editNamed', { name: record.name })"
                  @click="openForm(record)"
                >
                  {{ t('edit') }}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  :disabled="isChanging"
                  :aria-label="
                    t(record.is_active ? 'settings.deactivateNamed' : 'settings.activateNamed', {
                      name: record.name,
                    })
                  "
                  @click="toggleActive(record)"
                >
                  {{ t(record.is_active ? 'settings.deactivate' : 'settings.activate') }}
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </QueryState>
    <FormDialog
      v-if="isFormOpen"
      :title="
        t(editedRecord ? 'settings.editNamed' : `settings.${kind}.create`, { name: editedRecord?.name })
      "
      :description="t(`settings.${kind}.formHint`)"
      @close="isFormOpen = false"
    >
      <ReferenceForm
        :record="editedRecord"
        :needs-code="hasCode"
        :is-saving="isCreating || isChanging"
        :error="editedRecord ? changeError : creationError"
        @save="save"
        @cancel="isFormOpen = false"
      />
    </FormDialog>
  </section>
</template>
