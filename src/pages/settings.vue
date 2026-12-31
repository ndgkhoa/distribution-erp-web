<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import CompanyLimits from '@/features/settings/components/company-limits.vue'
import ReferenceList from '@/features/settings/components/reference-list.vue'
import VatCategories from '@/features/settings/components/vat-categories.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'

definePage({ meta: { title: 'menu.items.settings', permission: 'settings.manage' } })
const REFERENCE_KINDS = ['warehouses', 'categories', 'units'] as const
const TABS = [...REFERENCE_KINDS, 'vat', 'limits'] as const

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const openTab = computed(() => TABS.find((tab) => tab === route.query.tab) ?? 'warehouses')

async function showTab(tab: string | number): Promise<void> {
  await router.replace({ query: { tab } })
}
</script>

<template>
  <PageHeader :title="t('menu.items.settings')" />
  <Tabs :model-value="openTab" class="gap-4" @update:model-value="showTab">
    <TabsList class="max-w-full justify-start overflow-x-auto">
      <TabsTrigger v-for="tab in TABS" :key="tab" :value="tab" class="flex-none px-3">
        {{ t(`settings.tabs.${tab}`) }}
      </TabsTrigger>
    </TabsList>
    <TabsContent v-for="kind in REFERENCE_KINDS" :key="kind" :value="kind">
      <ReferenceList :kind="kind" />
    </TabsContent>
    <TabsContent value="vat"><VatCategories /></TabsContent>
    <TabsContent value="limits"><CompanyLimits /></TabsContent>
  </Tabs>
</template>
