<script setup lang="ts">
import { CircleAlert } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { readProblem } from '@/shared/api/problem'
import PageState from '@/shared/components/page-state.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'

const props = defineProps<{ isLoading: boolean; error: unknown }>()
defineEmits<{ retry: [] }>()
defineSlots<{ default: () => unknown }>()

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const wasLoaded = ref(false)
const hasFailed = computed(
  () => Boolean(props.error) && (!wasLoaded.value || readProblem(props.error) !== undefined),
)

watch(
  () => !props.isLoading && !props.error,
  (isLoaded) => {
    if (isLoaded) wasLoaded.value = true
  },
  { immediate: true },
)
</script>

<template>
  <div v-if="isLoading" class="grid gap-3" aria-busy="true">
    <Skeleton class="h-9 w-full" />
    <Skeleton class="h-9 w-full" />
    <Skeleton class="h-9 w-full" />
  </div>
  <PageState
    v-else-if="hasFailed"
    role="alert"
    :icon="CircleAlert"
    :title="t('list.failed')"
    :detail="toMessage(error)"
  >
    <Button variant="outline" type="button" @click="$emit('retry')">{{ t('retry') }}</Button>
  </PageState>
  <slot v-else />
</template>
