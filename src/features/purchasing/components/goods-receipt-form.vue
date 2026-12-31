<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import GoodsReceiptLineFields from '@/features/purchasing/components/goods-receipt-line-fields.vue'
import {
  toReceiptContent,
  toReceiptFormValues,
  zGoodsReceiptForm,
} from '@/features/purchasing/schemas/goods-receipt-form-schema'
import type { GoodsReceipt, PurchaseOrder, UpdateGoodsReceiptRequest } from '@/shared/api/generated/types.gen'
import FieldError from '@/shared/components/field-error.vue'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import FormSection from '@/shared/components/form-section.vue'
import LeaveGuard from '@/shared/components/leave-guard.vue'
import TextField from '@/shared/components/text-field.vue'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { validateForm } from '@/shared/lib/validate-form'

const props = defineProps<{
  order: PurchaseOrder
  receipt?: GoodsReceipt | undefined
  isSaving: boolean
  isSaved: boolean
  error: unknown
}>()
const emit = defineEmits<{ save: [content: Omit<UpdateGoodsReceiptRequest, 'version'>]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError } = useFieldError()
const form = useForm({
  defaultValues: toReceiptFormValues(props.order, props.receipt),
  validators: { onSubmit: validateForm(zGoodsReceiptForm) },
  onSubmit: ({ value }) => {
    emit('save', toReceiptContent(value))
  },
})
const { Field } = form
const values = form.useSelector((state) => state.values)
const isDirty = form.useSelector((state) => state.isDirty)
const wasSubmitted = form.useSelector(({ submissionAttempts }) => submissionAttempts > 0)
const issues = computed(() =>
  wasSubmitted.value ? (zGoodsReceiptForm.safeParse(values.value).error?.issues ?? []) : [],
)
const lineErrors = computed(
  () =>
    new Map(
      issues.value.flatMap((issue) => {
        const [, index] = issue.path
        const message = toFieldError([issue])
        return typeof index === 'number' && message ? [[index, message] as const] : []
      }),
    ),
)
const goodsError = computed(() => {
  const issue = issues.value.find(({ path }) => path.length === 1 && path[0] === 'lines')
  return issue && toFieldError([issue])
})
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <LeaveGuard :has-unsaved-input="isDirty && !isSaved" />
    <FormAlert v-if="error" :message="toMessage(error)" />
    <FormSection
      :title="t('receipts.source', { order: order.number })"
      :description="
        t('receipts.sourceDetail', { supplier: order.supplier.name, warehouse: order.warehouse.name })
      "
    >
      <Field v-slot="{ field, state }" name="delivery_note">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('receipts.deliveryNote')"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
      <Field v-slot="{ field, state }" name="note">
        <TextField
          :model-value="state.value"
          autocomplete="off"
          :label="t('receipts.note')"
          :error="toFieldError(state.meta.errors)"
          @update:model-value="field.handleChange"
        />
      </Field>
    </FormSection>
    <section class="overflow-hidden rounded-lg border bg-card">
      <div class="grid gap-1 p-4 md:p-6">
        <h2 class="text-base font-semibold">{{ t('receipts.goods') }}</h2>
        <p class="text-sm text-muted-foreground">{{ t('receipts.goodsHint') }}</p>
        <FieldError v-if="goodsError" :message="goodsError" />
      </div>
      <Field v-slot="{ field, state }" name="lines">
        <GoodsReceiptLineFields
          :model-value="state.value"
          :line-errors="lineErrors"
          @update:model-value="field.handleChange"
        />
      </Field>
    </section>
    <FormButtons :submit-label="t('receipts.save')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
