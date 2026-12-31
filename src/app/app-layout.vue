<script setup lang="ts">
import { LayoutDashboard } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import SignedInUser from '@/features/identity/components/signed-in-user.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'

const { t } = useI18n()
const router = useRouter()
const { user, reload } = useCurrentUser()

async function openSignIn(): Promise<void> {
  await router.push('/login')
}
</script>

<template>
  <div v-if="user" class="grid min-h-svh grid-rows-[auto_1fr] md:grid-cols-[15rem_1fr]">
    <header class="flex items-center justify-between gap-4 border-b px-6 py-3 md:col-span-2">
      <RouterLink to="/" class="font-semibold">{{ t('app.name') }}</RouterLink>
      <SignedInUser :user="user" @signed-out="openSignIn" />
    </header>
    <nav :aria-label="t('menu.label')" class="hidden border-r bg-sidebar p-3 md:block">
      <RouterLink
        to="/"
        class="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-sidebar-accent"
        exact-active-class="bg-sidebar-accent font-medium"
      >
        <LayoutDashboard aria-hidden="true" class="size-4" />
        {{ t('dashboard.title') }}
      </RouterLink>
    </nav>
    <main class="grid content-start gap-4 p-6">
      <slot />
    </main>
  </div>
  <main v-else class="grid min-h-svh place-content-center gap-4 p-6 text-center">
    <h1 class="text-xl font-semibold">{{ t('problems.offline') }}</h1>
    <Button type="button" @click="reload">{{ t('retry') }}</Button>
  </main>
</template>
