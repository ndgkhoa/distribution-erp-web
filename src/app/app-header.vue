<script setup lang="ts">
import { PanelLeft, RotateCcw } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import AppBreadcrumb from '@/app/app-breadcrumb.vue'
import SignedInUser from '@/features/identity/components/signed-in-user.vue'
import type { Me } from '@/shared/api/generated/types.gen'
import ConfirmDialog from '@/shared/components/confirm-dialog.vue'
import PreferencesMenu from '@/shared/components/preferences-menu.vue'
import { Button } from '@/shared/ui/button'
import { DropdownMenuItem } from '@/shared/ui/dropdown-menu'
import { useSidebar } from '@/shared/ui/sidebar'

defineProps<{ user: Me }>()

const HAS_SAMPLE_DATA = import.meta.env.VITE_API_MODE === 'mock'

const { t } = useI18n()
const router = useRouter()
const { toggleSidebar } = useSidebar()
const isResetOpen = ref(false)

async function openSignIn(): Promise<void> {
  await router.push('/login')
}

async function resetSampleData(): Promise<void> {
  const mockApi = await import('#mock-api/browser.ts')
  await mockApi.resetSampleData()
  window.location.assign('/login')
}
</script>

<template>
  <header class="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-card px-4">
    <div class="flex min-w-0 items-center gap-2">
      <Button variant="ghost" size="icon" type="button" :aria-label="t('menu.toggle')" @click="toggleSidebar">
        <PanelLeft aria-hidden="true" />
      </Button>
      <AppBreadcrumb />
    </div>
    <div class="flex shrink-0 items-center gap-2">
      <PreferencesMenu />
      <SignedInUser :user="user" @signed-out="openSignIn">
        <template v-if="HAS_SAMPLE_DATA" #extraItems>
          <DropdownMenuItem @select="isResetOpen = true">
            <RotateCcw aria-hidden="true" />
            {{ t('sampleData.reset') }}
          </DropdownMenuItem>
        </template>
      </SignedInUser>
    </div>
    <ConfirmDialog
      v-model:open="isResetOpen"
      is-destructive
      :title="t('sampleData.title')"
      :description="t('sampleData.description')"
      :confirm-label="t('sampleData.reset')"
      @confirm="resetSampleData"
    />
  </header>
</template>
