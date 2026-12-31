<script setup lang="ts">
import { useRoute } from 'vue-router'

import AppLayout from '@/app/app-layout.vue'

const route = useRoute()
</script>

<template>
  <RouterView v-if="route.meta.isPublic" />
  <AppLayout v-else>
    <RouterView />
  </AppLayout>
</template>
