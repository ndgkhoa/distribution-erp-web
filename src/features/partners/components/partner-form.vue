<script setup lang="ts">
import { useForm } from '@tanstack/vue-form'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import CreditLimitField from '@/features/partners/components/credit-limit-field.vue'
import DeliveryAddressFields from '@/features/partners/components/delivery-address-fields.vue'
import { usePartnerRoles } from '@/features/partners/composables/use-partner-roles'
import { toFormValues, toPartnerRequest, zPartnerForm } from '@/features/partners/schemas/partner-form-schema'
import type { CreatePartnerRequest, Partner } from '@/shared/api/generated/types.gen'
import { zPartnerKind, zPartnerRole } from '@/shared/api/generated/zod.gen'
import CheckboxGroup from '@/shared/components/checkbox-group.vue'
import FormAlert from '@/shared/components/form-alert.vue'
import FormButtons from '@/shared/components/form-buttons.vue'
import FormSection from '@/shared/components/form-section.vue'
import NumberField from '@/shared/components/number-field.vue'
import SelectField from '@/shared/components/select-field.vue'
import TextField from '@/shared/components/text-field.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { useFieldError } from '@/shared/composables/use-field-error'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { validateForm } from '@/shared/lib/validate-form'

const props = defineProps<{ partner?: Partner | undefined; isSaving: boolean; error: unknown }>()
const emit = defineEmits<{ save: [request: CreatePartnerRequest]; cancel: [] }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { toFieldError, toApiFieldError, hasFieldErrors } = useFieldError()
const { can } = useCurrentUser()
const { roleOptions } = usePartnerRoles()
const form = useForm({
  defaultValues: toFormValues(props.partner),
  validators: { onSubmit: validateForm(zPartnerForm) },
  onSubmit: ({ value }) => {
    emit('save', toPartnerRequest(value))
  },
})
const { Field } = form
const kind = form.useSelector(({ values }) => values.kind)
const roles = form.useSelector(({ values }) => values.roles)
const isTermsLocked = computed(() => roles.value.includes('customer') && !can('partner.credit'))
const kinds = computed(() =>
  zPartnerKind.options.map((option) => ({ value: option, label: t(`partners.kinds.${option}`) })),
)

function errorOf(name: string, errors: readonly unknown[]): string | undefined {
  return toFieldError(errors) ?? toApiFieldError(props.error, name)
}
</script>

<template>
  <form class="grid grid-cols-1 gap-4" novalidate @submit.prevent="form.handleSubmit()">
    <FormAlert v-if="error && !hasFieldErrors(error)" :message="toMessage(error)" />
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <div class="grid grid-cols-1 content-start gap-4 xl:col-span-2">
        <FormSection :title="t('partners.sections.identity')">
          <Field v-slot="{ field, state }" name="name">
            <TextField
              class="@lg:col-span-2"
              :model-value="state.value"
              autocomplete="off"
              :label="t('partners.name')"
              :error="errorOf('name', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-slot="{ field, state }" name="kind">
            <SelectField
              :model-value="state.value"
              :label="t('partners.kind')"
              :options="kinds"
              @update:model-value="field.handleChange(zPartnerKind.parse($event))"
            />
          </Field>
          <Field v-slot="{ field, state }" name="tax_code">
            <TextField
              :model-value="state.value"
              autocomplete="off"
              :label="t('partners.taxCode')"
              :hint="t(`partners.taxCodeHints.${kind}`)"
              :error="errorOf('tax_code', state.meta.errors)"
              @update:model-value="field.handleChange($event.trim())"
            />
          </Field>
        </FormSection>
        <FormSection :title="t('partners.sections.contact')">
          <Field v-slot="{ field, state }" name="phone">
            <TextField
              :model-value="state.value"
              autocomplete="off"
              :label="t('partners.phone')"
              :error="errorOf('phone', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-slot="{ field, state }" name="email">
            <TextField
              :model-value="state.value"
              type="email"
              autocomplete="off"
              :label="t('partners.email')"
              :error="errorOf('email', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-slot="{ field, state }" name="billing_address">
            <TextField
              class="@lg:col-span-2"
              :model-value="state.value"
              autocomplete="off"
              :label="t('partners.billingAddress')"
              :error="errorOf('billing_address', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
          <Field v-if="roles.includes('customer')" v-slot="{ field, state }" name="delivery_addresses">
            <DeliveryAddressFields
              class="@lg:col-span-2"
              :model-value="state.value"
              :error="errorOf('delivery_addresses', state.meta.errors)"
              @update:model-value="field.handleChange"
            />
          </Field>
        </FormSection>
      </div>
      <div class="grid grid-cols-1 content-start gap-4">
        <FormSection :title="t('partners.sections.dealing')">
          <Field v-slot="{ field, state }" name="roles">
            <CheckboxGroup
              :model-value="state.value"
              :label="t('partners.role')"
              :options="roleOptions"
              :error="errorOf('roles', state.meta.errors)"
              @update:model-value="field.handleChange($event.map((role) => zPartnerRole.parse(role)))"
            />
          </Field>
          <p v-if="isTermsLocked" class="text-sm text-muted-foreground @lg:col-span-2">
            {{ t(partner ? 'partners.termsLocked' : 'partners.firstTerms') }}
          </p>
          <template v-else>
            <Field v-slot="{ field, state }" name="payment_terms_days">
              <NumberField
                :model-value="state.value"
                :suffix="t('partners.days')"
                :label="t('partners.paymentTerms')"
                :hint="t('partners.paymentTermsHint')"
                :error="errorOf('payment_terms_days', state.meta.errors)"
                @update:model-value="field.handleChange"
              />
            </Field>
            <Field v-if="roles.includes('customer')" v-slot="{ field, state }" name="credit_limit">
              <CreditLimitField
                :model-value="state.value"
                :error="errorOf('credit_limit', state.meta.errors)"
                @update:model-value="field.handleChange"
              />
            </Field>
          </template>
        </FormSection>
      </div>
    </div>
    <FormButtons :submit-label="t('save')" :is-saving="isSaving" @cancel="$emit('cancel')" />
  </form>
</template>
