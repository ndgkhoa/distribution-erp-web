<script setup lang="ts">
import { X } from '@lucide/vue'
import { ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'

import type { NamedReference, Partner, PartnerRole } from '@/shared/api/generated/types.gen'
import FieldError from '@/shared/components/field-error.vue'
import SearchPicker from '@/shared/components/search-picker.vue'
import { usePartnerOptions } from '@/shared/composables/use-order-choices'
import { Button } from '@/shared/ui/button'

const props = defineProps<{ role: PartnerRole; error?: string | undefined; includesInactive?: boolean }>()
const partner = defineModel<NamedReference | null>({ required: true })

const emit = defineEmits<{ pick: [partner: Partner] }>()

const { t } = useI18n()
const labelId = useId()
const searchText = ref('')
const options = usePartnerOptions(
  () => ({ role: props.role, ...(!props.includesInactive && { status: 'active' }) }),
  searchText,
)

function pick(option: Partner): void {
  partner.value = { id: option.id, name: option.name }
  emit('pick', option)
}
</script>

<template>
  <div class="grid gap-2" role="group" :aria-labelledby="labelId">
    <span :id="labelId" class="text-sm leading-none font-medium">{{
      t(`orders.partners.${role}.label`)
    }}</span>
    <div
      v-if="partner"
      class="flex min-h-10 items-center justify-between gap-2 rounded-md border border-input bg-card pl-3 text-sm"
    >
      <span class="py-1.5">{{ partner.name }}</span>
      <Button
        variant="ghost"
        size="icon"
        type="button"
        :aria-label="t(`orders.partners.${role}.change`)"
        @click="partner = null"
      >
        <X aria-hidden="true" />
      </Button>
    </div>
    <SearchPicker
      v-else
      v-slot="{ option }"
      :label="t(`orders.partners.${role}.find`)"
      :empty-text="t(`orders.partners.${role}.none`)"
      :options="options"
      @search="searchText = $event"
      @pick="pick"
    >
      <span class="grid">
        <span class="font-medium">{{ option.name }}</span>
        <span class="text-xs text-muted-foreground">{{ option.tax_code }}</span>
      </span>
    </SearchPicker>
    <FieldError v-if="error" :message="error" />
  </div>
</template>
