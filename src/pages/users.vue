<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import UserList from '@/features/identity/components/user-list.vue'

definePage({ meta: { title: 'menu.items.users', permission: 'user.manage' } })

const { t } = useI18n()
</script>

<template>
  <h1 class="text-2xl font-semibold">{{ t('menu.items.users') }}</h1>
  <UserList />
</template>
