<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import PartnerForm from '@/features/partners/components/partner-form.vue'
import { usePartnerChanges } from '@/features/partners/composables/use-partner-changes'
import type { CreatePartnerRequest } from '@/shared/api/generated/types.gen'

const { t } = useI18n()
const router = useRouter()
const {
  creation: { mutateAsync: createPartner, isPending, error },
} = usePartnerChanges()

async function save(request: CreatePartnerRequest): Promise<void> {
  const partner = await createPartner(request).catch(() => undefined)
  if (!partner) return
  toast.success(t('partners.saved', { name: partner.name }))
  await router.push(`/partners/${partner.id}`)
}
</script>

<template>
  <PartnerForm :is-saving="isPending" :error="error" @save="save" @cancel="router.push('/partners')" />
</template>
