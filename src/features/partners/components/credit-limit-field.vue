<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import NumberField from '@/shared/components/number-field.vue'
import SelectField from '@/shared/components/select-field.vue'

defineProps<{ error?: string | undefined }>()
const limit = defineModel<number | null>({ required: true })

const { t } = useI18n()
const choices = computed(() => [
  { value: 'limited', label: t('partners.limited') },
  { value: 'unlimited', label: t('partners.unlimited') },
])

function choose(choice: string): void {
  limit.value = choice === 'unlimited' ? null : 0
}
</script>

<template>
  <SelectField
    :model-value="limit === null ? 'unlimited' : 'limited'"
    :label="t('partners.credit')"
    :options="choices"
    @update:model-value="choose"
  />
  <NumberField
    v-if="limit !== null"
    v-model="limit"
    suffix="đ"
    :label="t('partners.creditLimit')"
    :hint="t('partners.creditLimitHint')"
    :error="error"
  />
</template>
