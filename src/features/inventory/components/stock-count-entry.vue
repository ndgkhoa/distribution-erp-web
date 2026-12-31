<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import StockProductLink from '@/features/inventory/components/stock-product-link.vue'
import { useStockCountChanges } from '@/features/inventory/composables/use-stock-count-changes'
import {
  readDifference,
  toCountEntries,
  toCountFormValues,
  zStockCountForm,
} from '@/features/inventory/schemas/stock-count-form-schema'
import type { StockCount } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import FormAlert from '@/shared/components/form-alert.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table'

const props = defineProps<{ count: StockCount }>()

const { t, n } = useI18n()
const { toMessage } = useProblemMessage()
const { entry, submission } = useStockCountChanges(props.count.id)
const { mutateAsync: saveEntries } = entry
const { mutateAsync: submitCount } = submission
const version = ref(props.count.version)
const isConfirmationOpen = ref(false)
const isSending = ref(false)
const form = useForm({
  defaultValues: toCountFormValues(props.count.lines),
  validators: { onSubmit: zStockCountForm },
  onSubmit: async ({ value }) => {
    const lines = toCountEntries(props.count.lines, value)
    const saved = await saveEntries({ version: version.value, lines }).catch(() => undefined)
    if (!saved) return
    version.value = saved.version
    if (isSending.value) await send(saved)
    else toast.success(t('counts.saved'))
  },
})
const { Field } = form
const entered = form.useSelector(({ values }) => values.lines)
const differences = computed(() =>
  props.count.lines.map((line, index) => readDifference(line, entered.value[index])),
)
const uncountedLines = computed(() => differences.value.filter((difference) => difference === null).length)
const error = computed(() => submission.error.value ?? entry.error.value)
const isSaving = computed(() => entry.isPending.value || submission.isPending.value)

async function send({ number }: StockCount): Promise<void> {
  const sent = await submitCount({ version: version.value }).catch(() => undefined)
  if (sent) toast.success(t('counts.submitted', { number }))
}

async function save(sends: boolean): Promise<void> {
  isSending.value = sends
  await form.handleSubmit()
}

function askToSend(): void {
  const isPartial = uncountedLines.value > 0 && uncountedLines.value < props.count.lines.length
  if (isPartial) isConfirmationOpen.value = true
  else void save(true)
}

function needsReason(index: number): boolean {
  return Boolean(differences.value[index]) && !entered.value[index]?.reason.trim()
}

function formatDifference(difference: number | null | undefined): string {
  return typeof difference === 'number' ? n(difference, { signDisplay: 'exceptZero' }) : ''
}
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="save(false)">
    <FormAlert v-if="error" :message="toMessage(error)" />
    <div class="overflow-hidden rounded-lg border bg-card">
      <Table>
        <TableCaption class="sr-only">{{ t('counts.products') }}</TableCaption>
        <TableHeader class="bg-muted/50">
          <TableRow class="hover:bg-transparent">
            <TableHead class="px-4">{{ t('stock.product') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('counts.recorded') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('counts.counted') }}</TableHead>
            <TableHead class="px-4 text-right">{{ t('counts.difference') }}</TableHead>
            <TableHead class="px-4">{{ t('reason') }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="(line, index) in count.lines" :key="line.product.id">
            <TableCell class="px-4 py-1"><StockProductLink :product="line.product" /></TableCell>
            <TableCell class="px-4 text-right tabular-nums">{{ n(line.recorded) }}</TableCell>
            <TableCell class="px-4 py-1.5 text-right">
              <Field v-slot="{ field, state }" :name="`lines[${index}].counted`">
                <Input
                  class="ml-auto w-28 text-right tabular-nums"
                  inputmode="numeric"
                  autocomplete="off"
                  :model-value="state.value"
                  :aria-label="t('counts.countedOf', { name: line.product.name })"
                  :aria-invalid="state.meta.errors.length > 0"
                  @update:model-value="field.handleChange(String($event))"
                />
              </Field>
            </TableCell>
            <TableCell
              class="w-24 px-4 text-right tabular-nums"
              :class="differences[index] ? 'font-semibold' : 'text-muted-foreground'"
            >
              {{ formatDifference(differences[index]) }}
            </TableCell>
            <TableCell class="px-4 py-1.5">
              <Field v-if="differences[index]" v-slot="{ field, state }" :name="`lines[${index}].reason`">
                <Input
                  class="min-w-56"
                  autocomplete="off"
                  :model-value="state.value"
                  :placeholder="t('counts.reasonPlaceholder')"
                  :aria-label="t('counts.reasonOf', { name: line.product.name })"
                  :aria-invalid="isSending && needsReason(index)"
                  @update:model-value="field.handleChange(String($event))"
                />
              </Field>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <div class="flex flex-wrap items-center justify-end gap-2">
      <p class="mr-auto text-sm text-muted-foreground" aria-live="polite">
        {{ t('counts.uncounted', { count: uncountedLines }) }}
      </p>
      <Button variant="outline" type="submit" :disabled="isSaving">{{ t('counts.save') }}</Button>
      <Button type="button" :disabled="isSaving" @click="askToSend">{{ t('counts.submit') }}</Button>
    </div>
  </form>
  <ConfirmDialog
    v-model:open="isConfirmationOpen"
    :title="t('counts.partialTitle', { count: uncountedLines })"
    :description="t('counts.partialEffect')"
    :confirm-label="t('counts.submit')"
    @confirm="save(true)"
  />
</template>
