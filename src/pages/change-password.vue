<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import ChangePasswordForm from '@/features/identity/components/change-password-form.vue'
import AppLogo from '@/shared/components/app-logo.vue'
import PreferencesMenu from '@/shared/components/preferences-menu.vue'

definePage({ meta: { isBare: true, title: 'temporaryPassword.title' } })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

async function openRequestedPage(): Promise<void> {
  const { next } = route.query
  await router.replace(typeof next === 'string' ? next : '/')
}
</script>

<template>
  <main class="flex min-h-dvh flex-col bg-card p-6">
    <div class="flex items-center justify-between">
      <AppLogo />
      <PreferencesMenu />
    </div>
    <div class="m-auto grid w-full max-w-sm gap-8 py-10">
      <div class="grid gap-1.5">
        <h1 class="text-2xl font-semibold">{{ t('temporaryPassword.title') }}</h1>
        <p class="text-sm text-muted-foreground">{{ t('temporaryPassword.description') }}</p>
      </div>
      <ChangePasswordForm @changed="openRequestedPage" />
    </div>
  </main>
</template>
