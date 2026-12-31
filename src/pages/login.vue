<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import SignInForm from '@/features/identity/components/sign-in-form.vue'
import { Card, CardContent, CardDescription, CardHeader } from '@/shared/ui/card'

definePage({ meta: { isPublic: true } })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

async function openRequestedPage(): Promise<void> {
  const { next } = route.query
  await router.replace(typeof next === 'string' ? next : '/')
}
</script>

<template>
  <main class="grid min-h-svh place-items-center bg-muted p-6">
    <Card class="w-full max-w-sm">
      <CardHeader>
        <h1 class="text-xl font-semibold">{{ t('app.name') }}</h1>
        <CardDescription>{{ t('signIn.description') }}</CardDescription>
      </CardHeader>
      <CardContent>
        <SignInForm @signed-in="openRequestedPage" />
      </CardContent>
    </Card>
  </main>
</template>
