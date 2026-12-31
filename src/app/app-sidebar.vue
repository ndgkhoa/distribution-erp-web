<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { locate, menuFor } from '@/app/main-menu'
import AppLogo from '@/shared/components/app-logo.vue'
import { useCurrentUser } from '@/shared/composables/use-current-user'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/shared/ui/sidebar'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { can } = useCurrentUser()
const { setOpenMobile } = useSidebar()
const groups = computed(() => menuFor(can))
const openItemPath = computed(() => locate(route.path)?.item.path)

function isBuilt(path: string): boolean {
  return router.resolve(path).name !== '/[...path]'
}
</script>

<template>
  <Sidebar collapsible="icon">
    <nav :aria-label="t('menu.label')" class="flex min-h-0 flex-1 flex-col">
      <SidebarHeader class="h-14 justify-center border-b border-sidebar-border px-2">
        <RouterLink
          to="/"
          class="rounded-md text-sidebar-accent-foreground ring-sidebar-ring outline-none focus-visible:ring-2"
        >
          <AppLogo />
        </RouterLink>
      </SidebarHeader>
      <SidebarContent class="gap-0 py-2">
        <SidebarGroup v-for="group in groups" :key="group.key" class="py-1">
          <SidebarGroupLabel class="text-sidebar-foreground">
            {{ t(`menu.groups.${group.key}`) }}
          </SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem v-for="item in group.items" :key="item.key">
              <SidebarMenuButton
                v-if="isBuilt(item.path)"
                as-child
                class="h-9 data-[active=true]:bg-sidebar-primary/15 dark:data-[active=true]:bg-sidebar-primary/25"
                :is-active="openItemPath === item.path"
                :tooltip="t(`menu.items.${item.key}`)"
              >
                <RouterLink :to="item.path" @click="setOpenMobile(false)">
                  <component :is="item.icon" aria-hidden="true" />
                  <span>{{ t(`menu.items.${item.key}`) }}</span>
                </RouterLink>
              </SidebarMenuButton>
              <template v-else>
                <SidebarMenuButton class="h-9" disabled>
                  <component :is="item.icon" aria-hidden="true" />
                  <span>{{ t(`menu.items.${item.key}`) }}</span>
                </SidebarMenuButton>
                <SidebarMenuBadge class="top-2 font-normal text-sidebar-foreground/90">{{
                  t('menu.comingSoon')
                }}</SidebarMenuBadge>
              </template>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </nav>
  </Sidebar>
</template>
