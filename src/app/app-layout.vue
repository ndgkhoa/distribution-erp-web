<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import AppHeader from '@/app/app-header.vue'
import AppSidebar from '@/app/app-sidebar.vue'
import PermissionGate from '@/app/permission-gate.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Button } from '@/shared/ui/button'
import { SidebarProvider } from '@/shared/ui/sidebar'

const { t } = useI18n()
const route = useRoute()
const { user, reload } = useCurrentUser()
</script>

<template>
  <SidebarProvider v-if="user">
    <a
      href="#content"
      class="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
    >
      {{ t('skipToContent') }}
    </a>
    <AppSidebar />
    <div class="flex min-w-0 flex-1 flex-col">
      <AppHeader :user="user" />
      <main id="content" tabindex="-1" class="grid grid-cols-1 content-start gap-6 p-4 outline-none md:p-6">
        <PermissionGate :permission="route.meta.permission"><slot /></PermissionGate>
      </main>
    </div>
  </SidebarProvider>
  <main v-else class="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center">
    <h1 class="text-xl font-semibold">{{ t('problems.offline') }}</h1>
    <Button type="button" @click="reload">{{ t('retry') }}</Button>
  </main>
</template>
