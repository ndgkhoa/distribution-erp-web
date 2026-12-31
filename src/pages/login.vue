<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import SignInForm from '@/features/identity/components/sign-in-form.vue'
import SignInIntroduction from '@/features/identity/components/sign-in-introduction.vue'
import AppLogo from '@/shared/components/app-logo.vue'
import PreferencesMenu from '@/shared/components/preferences-menu.vue'
import SampleDataDialog from '@/shared/components/sample-data-dialog.vue'
import { useSampleData } from '@/shared/composables/use-sample-data'
import { Button } from '@/shared/ui/button'

definePage({ meta: { isPublic: true, title: 'signIn.title' } })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { reset: resetSampleData } = useSampleData()
const isResetOpen = ref(false)

async function openRequestedPage(): Promise<void> {
  const { next } = route.query
  await router.replace(typeof next === 'string' ? next : '/')
}
</script>

<template>
  <div class="grid min-h-dvh lg:grid-cols-2">
    <SignInIntroduction class="hidden lg:flex" />
    <main class="flex flex-col bg-card p-6">
      <div class="flex items-center justify-between">
        <AppLogo class="lg:invisible" />
        <PreferencesMenu />
      </div>
      <div class="m-auto grid w-full max-w-sm gap-8 py-10">
        <div class="grid gap-1.5">
          <h1 class="text-2xl font-semibold">{{ t('signIn.title') }}</h1>
          <p class="text-sm text-muted-foreground">{{ t('signIn.description') }}</p>
        </div>
        <SignInForm @signed-in="openRequestedPage" />
      </div>
      <template v-if="resetSampleData">
        <Button
          variant="link"
          type="button"
          class="self-center text-muted-foreground"
          @click="isResetOpen = true"
        >
          {{ t('sampleData.reset') }}
        </Button>
        <SampleDataDialog v-model:open="isResetOpen" />
      </template>
    </main>
  </div>
</template>
