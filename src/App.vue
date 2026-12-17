<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import AppLoading from '@/components/AppLoading.vue'

const ready = ref(false)
const entering = ref(true)
</script>

<template>
  <main v-if="ready" :inert="entering">
    <RouterView />
  </main>
  <AppLoading v-if="entering" @ready="ready = true" @finish="entering = false" />
</template>
