<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

/** 返回上一页，直接进入页面时回到首页 */
function handleBack() {
  if (router.options.history.state.back) {
    router.back()
    return
  }

  void router.replace({ name: 'home' })
}
</script>

<template>
  <div class="grid-lottery-page">
    <VanNavBar
      title="九宫格抽奖"
      left-text="返回"
      left-arrow
      safe-area-inset-top
      @click-left="handleBack"
    />
    <section class="grid-lottery-content" aria-labelledby="grid-lottery-title">
      <h1 id="grid-lottery-title" class="grid-lottery-title">九宫格抽奖</h1>
    </section>
  </div>
</template>

<style scoped lang="scss">
.grid-lottery-page {
  min-height: 100dvh;
  background: #f7f8fa;
}

.grid-lottery-content {
  padding: 24px 16px;
  text-align: center;
}

.grid-lottery-title {
  margin: 0;
  color: #323233;
  font-size: 20px;
  font-weight: 500;
}
</style>
