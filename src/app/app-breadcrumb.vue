<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import { locate } from '@/app/main-menu'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb'

interface Crumb {
  readonly text: string
  readonly path?: string
}

const { t } = useI18n()
const route = useRoute()
const ancestors = computed<Crumb[]>(() => {
  const location = locate(route.path)
  if (!location || route.path === '/') return []
  const group = { text: t(`menu.groups.${location.group.key}`) }
  if (route.path === location.item.path) return [group]
  return [group, { text: t(`menu.items.${location.item.key}`), path: location.item.path }]
})
const currentPage = computed(() => (route.meta.title ? t(route.meta.title) : ''))
</script>

<template>
  <Breadcrumb :aria-label="t('breadcrumb')" class="min-w-0">
    <BreadcrumbList class="flex-nowrap">
      <template v-for="crumb in ancestors" :key="crumb.text">
        <BreadcrumbItem class="hidden whitespace-nowrap md:inline-flex">
          <BreadcrumbLink v-if="crumb.path" as-child>
            <RouterLink :to="crumb.path">{{ crumb.text }}</RouterLink>
          </BreadcrumbLink>
          <span v-else>{{ crumb.text }}</span>
        </BreadcrumbItem>
        <BreadcrumbSeparator class="hidden md:block" />
      </template>
      <BreadcrumbItem class="min-w-0">
        <BreadcrumbPage class="truncate font-medium">{{ currentPage }}</BreadcrumbPage>
      </BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
</template>
