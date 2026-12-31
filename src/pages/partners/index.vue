<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import PartnerList from '@/features/partners/components/partner-list.vue'
import PageHeader from '@/shared/components/page-header.vue'
import { Button } from '@/shared/ui/button'

definePage({ meta: { title: 'menu.items.partners', permission: ['partner.customer', 'partner.supplier'] } })

const { t } = useI18n()
</script>

<template>
  <PageHeader :title="t('menu.items.partners')">
    <Button as-child>
      <RouterLink to="/partners/new">
        <Plus aria-hidden="true" />
        {{ t('partners.create') }}
      </RouterLink>
    </Button>
  </PageHeader>
  <PartnerList />
</template>
