<script setup lang="ts">
import { X } from '@lucide/vue'
import { ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'

import { useSupplierOptions } from '@/features/purchasing/composables/use-order-choices'
import type { NamedReference } from '@/shared/api/generated/types.gen'
import FieldError from '@/shared/components/field-error.vue'
import SearchPicker from '@/shared/components/search-picker.vue'
import { Button } from '@/shared/ui/button'

defineProps<{ error?: string | undefined }>()
const supplier = defineModel<NamedReference | null>({ required: true })

const { t } = useI18n()
const labelId = useId()
const searchText = ref('')
const options = useSupplierOptions(searchText)

function pick({ id, name }: NamedReference): void {
  supplier.value = { id, name }
}
</script>

<template>
  <div class="grid gap-2" role="group" :aria-labelledby="labelId">
    <span :id="labelId" class="text-sm leading-none font-medium">{{ t('orders.supplier') }}</span>
    <div
      v-if="supplier"
      class="flex min-h-10 items-center justify-between gap-2 rounded-md border border-input bg-card pl-3 text-sm"
    >
      <span class="py-1.5">{{ supplier.name }}</span>
      <Button
        variant="ghost"
        size="icon"
        type="button"
        :aria-label="t('orders.changeSupplier')"
        @click="supplier = null"
      >
        <X aria-hidden="true" />
      </Button>
    </div>
    <SearchPicker
      v-else
      v-slot="{ option }"
      :label="t('orders.findSupplier')"
      :empty-text="t('orders.noSupplier')"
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
