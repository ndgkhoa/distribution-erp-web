<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  signers: readonly { readonly title: string; readonly note?: string; readonly name?: string }[]
}>()

const { t } = useI18n()
</script>

<template>
  <div class="flex break-inside-avoid justify-between gap-4 text-center">
    <div v-for="signer in signers" :key="signer.title" class="flex-1">
      <p class="font-semibold">{{ signer.title }}</p>
      <p v-if="signer.note" class="italic">{{ signer.note }}</p>
      <p class="italic">{{ t('prints.sign') }}</p>
      <p class="mt-20">{{ signer.name }}</p>
    </div>
  </div>
</template>
