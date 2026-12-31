<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import CreateUser from '@/features/identity/components/create-user.vue'
import UserList from '@/features/identity/components/user-list.vue'
import PageHeader from '@/shared/components/page-header.vue'

definePage({ meta: { title: 'menu.items.users', permission: 'user.manage' } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('menu.items.users')"><CreateUser /></PageHeader>
  <UserList />
</template>
