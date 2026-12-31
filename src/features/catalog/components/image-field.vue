<script setup lang="ts">
import { ImageUp, LoaderCircle, Trash2 } from '@lucide/vue'
import { useId, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import ProductImage from '@/features/catalog/components/product-image.vue'
import { useUploadProductImage } from '@/features/catalog/composables/use-upload-product-image'
import type { ProductImage as Image } from '@/shared/api/generated/types.gen'
import FieldError from '@/shared/components/field-error.vue'
import { useProblemMessage } from '@/shared/composables/use-problem-message'
import { Button } from '@/shared/ui/button'

const image = defineModel<Image | null>({ required: true })

const { t } = useI18n()
const { toMessage } = useProblemMessage()
const { mutate: upload, isPending, error } = useUploadProductImage()
const input = useTemplateRef('input')
const noteId = useId()

function uploadChosenFile(): void {
  const file = input.value?.files?.[0]
  if (!file) return
  upload(file, {
    onSuccess: (uploaded) => {
      image.value = uploaded
    },
  })
  input.value.value = ''
}
</script>

<template>
  <div role="group" :aria-label="t('products.image')" class="flex items-center gap-4">
    <ProductImage :image="image" class="size-24 shrink-0" />
    <div class="grid gap-2">
      <div class="flex flex-wrap gap-2">
        <input
          ref="input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="hidden"
          :aria-label="t('products.imageFile')"
          @change="uploadChosenFile"
        />
        <Button
          variant="outline"
          size="sm"
          type="button"
          :disabled="isPending"
          :aria-describedby="noteId"
          @click="input?.click()"
        >
          <LoaderCircle v-if="isPending" aria-hidden="true" class="animate-spin" />
          <ImageUp v-else aria-hidden="true" />
          {{ t(image ? 'products.replaceImage' : 'products.chooseImage') }}
        </Button>
        <Button v-if="image" variant="ghost" size="sm" type="button" @click="image = null">
          <Trash2 aria-hidden="true" />
          {{ t('products.removeImage') }}
        </Button>
      </div>
      <FieldError v-if="error" :id="noteId" :message="toMessage(error)" />
      <p v-else :id="noteId" class="text-sm text-muted-foreground">{{ t('products.imageHint') }}</p>
    </div>
  </div>
</template>
