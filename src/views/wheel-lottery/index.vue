<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

/** 返回上一页，直接进入抽奖页面时回到首页 */
function handleBack() {
  if (router.options.history.state.back) {
    router.back()
    return
  }

  void router.replace({ name: 'home' })
}
</script>

<template>
  <VanNavBar
    title="转盘抽奖"
    left-text="返回"
    left-arrow
    @click-left="handleBack"
  />
</template>
