<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import PartnerForm from '@/features/partners/components/partner-form.vue'
import { usePartner } from '@/features/partners/composables/use-partner'
import { usePartnerChanges } from '@/features/partners/composables/use-partner-changes'
import type { CreatePartnerRequest } from '@/shared/api/generated/types.gen'
import QueryState from '@/shared/components/query-state.vue'

const props = defineProps<{ partnerId: string }>()

const { t } = useI18n()
const router = useRouter()
const { data: partner, isPending: isLoading, error: partnerError, refetch } = usePartner(props.partnerId)
const {
  update: { mutateAsync: updatePartner, isPending, error },
} = usePartnerChanges()

async function save(changes: CreatePartnerRequest): Promise<void> {
  const saved = await updatePartner({ id: props.partnerId, changes }).catch(() => undefined)
  if (!saved) return
  toast.success(t('partners.saved', { name: saved.name }))
  await showPartner()
}

async function showPartner(): Promise<void> {
  await router.push(`/partners/${props.partnerId}`)
}
</script>

<template>
  <QueryState :is-loading="isLoading" :error="partnerError" @retry="refetch">
    <PartnerForm
      v-if="partner"
      :partner="partner"
      :is-saving="isPending"
      :error="error"
      @save="save"
      @cancel="showPartner"
    />
  </QueryState>
</template>
