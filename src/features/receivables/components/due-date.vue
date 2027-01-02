<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { useLocalDate } from '@/shared/composables/use-local-date'
import { toLocalDate } from '#kernel/local-date.ts'

const props = defineProps<{ date: string; isOpen: boolean }>()

const { t } = useI18n()
const { formatDate } = useLocalDate()
const isOverdue = computed(() => props.isOpen && props.date < toLocalDate(new Date()))
</script>

<template>
  <span class="grid">
    <span>{{ formatDate(date) }}</span>
    <span v-if="isOverdue" class="text-xs text-destructive">{{ t('payments.overdue') }}</span>
  </span>
</template>
