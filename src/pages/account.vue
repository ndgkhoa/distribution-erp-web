<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import AccountDetails from '@/features/identity/components/account-details.vue'
import ChangePasswordForm from '@/features/identity/components/change-password-form.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { Card, CardContent, CardDescription, CardHeader } from '@/shared/ui/card'

definePage({ meta: { title: 'account.title' } })

const { t } = useI18n()
const { user } = useCurrentUser()
</script>

<template>
  <h1 class="text-2xl font-semibold">{{ t('account.title') }}</h1>
  <div class="grid items-start gap-4 xl:grid-cols-2">
    <Card class="shadow-none">
      <CardHeader>
        <h2 class="text-base font-semibold">{{ t('account.details') }}</h2>
      </CardHeader>
      <CardContent class="grid gap-5"><AccountDetails v-if="user" :user="user" /></CardContent>
    </Card>
    <Card class="shadow-none">
      <CardHeader>
        <h2 class="text-base font-semibold">{{ t('account.changePassword') }}</h2>
        <CardDescription>{{ t('account.changePasswordEffect') }}</CardDescription>
      </CardHeader>
      <CardContent><ChangePasswordForm /></CardContent>
    </Card>
  </div>
</template>
