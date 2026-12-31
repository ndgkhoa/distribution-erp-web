<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import PageState from '@/shared/components/page-state.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'

defineProps<{ isLoading: boolean; error: unknown }>()
defineEmits<{ retry: [] }>()
defineSlots<{ default: () => unknown }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
</script>

<template>
  <div v-if="isLoading" class="grid gap-3" aria-busy="true">
    <Skeleton class="h-9 w-full" />
    <Skeleton class="h-9 w-full" />
    <Skeleton class="h-9 w-full" />
  </div>
  <PageState
    v-else-if="error"
    role="alert"
    :icon="CircleAlert"
    :title="t('list.failed')"
    :detail="toMessage(error)"
  >
    <Button variant="outline" type="button" @click="$emit('retry')">{{ t('retry') }}</Button>
  </PageState>
  <slot v-else />
</template>
