<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { createUserColumns } from '@/features/identity/columns/user-columns'
import UserActions from '@/features/identity/components/user-actions.vue'
import UserForm from '@/features/identity/components/user-form.vue'
import { useUpdateUser } from '@/features/identity/composables/use-update-user'
import { useUserList } from '@/features/identity/composables/use-user-list'
import type { User } from '@/shared/api/generated/types.gen'
import { zListUsersQuery, zRole, zUserStatus } from '@/shared/api/generated/zod.gen'
import DataTable from '@/shared/components/data-table/data-table.vue'
import FormAlert from '@/shared/components/form-alert.vue'
import SearchField from '@/shared/components/search-field.vue'
import SelectFilter from '@/shared/components/select-filter.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import { useListQuery } from '@/shared/composables/use-list-query'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { user: currentUser } = useCurrentUser()
const { query, hasFilters, change, search, clearFilters } = useListQuery(zListUsersQuery)
const { userPage, isFetching, error, reload } = useUserList(query)
const { mutate: updateUser, error: statusError } = useUpdateUser()
const editedUser = ref<User>()
const columns = computed(() => createUserColumns(t))
const roles = computed(() => zRole.options.map((role) => ({ value: role, label: t(`roles.${role}`) })))
const statuses = computed(() =>
  zUserStatus.options.map((status) => ({ value: status, label: t(`users.statuses.${status}`) })),
)

function changeStatus(user: User, status: User['status']): void {
  updateUser(
    { id: user.id, changes: { status } },
    {
      onSuccess: () => {
        toast.success(t(`users.statusChanged.${status}`, { name: user.full_name }))
      },
    },
  )
}

function closeForm(): void {
  editedUser.value = undefined
}

function finishEditing(user: User): void {
  closeForm()
  toast.success(t('users.saved', { name: user.full_name }))
}
</script>

<template>
  <FormAlert v-if="statusError" :message="toMessage(statusError)" />
  <DataTable
    name="users"
    :label="t('menu.items.users')"
    :columns="columns"
    :rows="userPage?.items"
    :total="userPage?.total ?? 0"
    :page="query.page"
    :page-size="query.page_size"
    :sort="query.sort"
    :is-fetching="isFetching"
    :has-filters="hasFilters"
    :error="error"
    @sort="change({ sort: $event })"
    @change-page="change({ page: $event })"
    @change-page-size="change({ page_size: $event })"
    @clear-filters="clearFilters"
    @retry="reload"
  >
    <template #filters>
      <SearchField class="w-full sm:w-72" :text="query.q ?? ''" :label="t('users.search')" @search="search" />
      <SelectFilter
        :label="t('account.role')"
        :any-label="t('users.anyRole')"
        :options="roles"
        :selected="query.role"
        @select="change({ role: $event })"
      />
      <SelectFilter
        :label="t('users.status')"
        :any-label="t('users.anyStatus')"
        :options="statuses"
        :selected="query.status"
        @select="change({ status: $event })"
      />
    </template>
    <template #actions="{ row }">
      <span v-if="row.id === currentUser?.id" class="text-muted-foreground">{{ t('users.you') }}</span>
      <UserActions v-else :user="row" @edit="editedUser = row" @change-status="changeStatus(row, $event)" />
    </template>
  </DataTable>
  <Dialog :open="Boolean(editedUser)" @update:open="closeForm">
    <DialogContent v-if="editedUser" class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('users.edit') }}</DialogTitle>
        <DialogDescription>{{ editedUser.full_name }} · {{ editedUser.email }}</DialogDescription>
      </DialogHeader>
      <UserForm
        :user="editedUser"
        :warehouses="currentUser?.warehouses ?? []"
        @saved="finishEditing"
        @cancel="closeForm"
      />
    </DialogContent>
  </Dialog>
</template>
