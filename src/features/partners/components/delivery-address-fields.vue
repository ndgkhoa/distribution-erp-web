<script setup lang="ts">
import { Plus, X } from '@lucide/vue'
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'

import type { DeliveryAddress } from '@/shared/api/generated/types.gen'
import FieldError from '@/shared/components/field-error.vue'
import TextField from '@/shared/components/text-field.vue'
import { Button } from '@/shared/ui/button'

defineProps<{ error?: string | undefined }>()
const addresses = defineModel<DeliveryAddress[]>({ required: true })

const MAX_ADDRESSES = 20

const { t } = useI18n()
const errorId = useId()

function add(): void {
  addresses.value = [...addresses.value, { name: '', address: '' }]
}

function change(index: number, changes: Partial<DeliveryAddress>): void {
  addresses.value = addresses.value.map((address, position) =>
    position === index ? { ...address, ...changes } : address,
  )
}

function remove(index: number): void {
  addresses.value = addresses.value.filter((_, position) => position !== index)
}
</script>

<template>
  <fieldset class="grid gap-3" :aria-describedby="error && errorId">
    <legend class="mb-2 text-sm font-medium">{{ t('partners.deliveryAddresses') }}</legend>
    <p class="text-sm text-muted-foreground">{{ t('partners.deliveryAddressesHint') }}</p>
    <div
      v-for="(address, index) in addresses"
      :key="index"
      class="grid grid-cols-[1fr_auto] gap-3 sm:grid-cols-[1fr_2fr_auto]"
    >
      <TextField
        class="col-start-1"
        :model-value="address.name"
        autocomplete="off"
        :label="t('partners.placeName')"
        @update:model-value="change(index, { name: $event })"
      />
      <TextField
        class="col-start-1 sm:col-start-2"
        :model-value="address.address"
        autocomplete="off"
        :label="t('partners.address')"
        @update:model-value="change(index, { address: $event })"
      />
      <Button
        variant="ghost"
        size="icon"
        type="button"
        class="col-start-2 row-start-1 mt-6 sm:col-start-3"
        :aria-label="t('partners.removeAddress', { position: index + 1 })"
        @click="remove(index)"
      >
        <X aria-hidden="true" />
      </Button>
    </div>
    <FieldError v-if="error" :id="errorId" :message="error" />
    <Button
      v-if="addresses.length < MAX_ADDRESSES"
      variant="outline"
      size="sm"
      type="button"
      class="justify-self-start"
      @click="add"
    >
      <Plus aria-hidden="true" />
      {{ t('partners.addAddress') }}
    </Button>
  </fieldset>
</template>
