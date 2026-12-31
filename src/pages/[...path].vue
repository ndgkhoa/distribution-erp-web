<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/ui/button'

const { t } = useI18n()
</script>

<template>
  <main class="mx-auto flex min-h-svh max-w-lg flex-col items-start justify-center gap-4 p-6">
    <h1 class="text-2xl font-semibold">{{ t('notFound.title') }}</h1>
    <Button as-child>
      <RouterLink to="/">{{ t('notFound.backHome') }}</RouterLink>
    </Button>
  </main>
</template>
