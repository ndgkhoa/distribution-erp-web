<script setup lang="ts">
import { PanelLeft } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import SignedInUser from '@/features/identity/components/signed-in-user.vue'
import type { Me } from '@/shared/api/generated/types.gen'
import PreferencesMenu from '@/shared/components/preferences-menu.vue'
import { Button } from '@/shared/ui/button'
import { useSidebar } from '@/shared/ui/sidebar'

defineProps<{ user: Me }>()

const { t } = useI18n()
const router = useRouter()
const { toggleSidebar } = useSidebar()

async function openSignIn(): Promise<void> {
  await router.push('/login')
}
</script>

<template>
  <header class="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-card px-4">
    <Button variant="ghost" size="icon" type="button" :aria-label="t('menu.toggle')" @click="toggleSidebar">
      <PanelLeft aria-hidden="true" />
    </Button>
    <div class="flex items-center gap-2">
      <PreferencesMenu />
      <SignedInUser :user="user" @signed-out="openSignIn" />
    </div>
  </header>
</template>
