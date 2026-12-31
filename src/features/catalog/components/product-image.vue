<script setup lang="ts">
import { Package } from '@lucide/vue'

import type { ProductImage } from '@/shared/api/generated/types.gen'

defineProps<{ image: ProductImage | null }>()
</script>

<template>
  <img
    v-if="image"
    :src="image.url"
    alt=""
    loading="lazy"
    class="aspect-square rounded-md border bg-muted object-cover"
  />
  <span
    v-else
    aria-hidden="true"
    class="grid aspect-square place-content-center rounded-md border bg-muted text-muted-foreground"
  >
    <Package class="size-4" />
  </span>
</template>
