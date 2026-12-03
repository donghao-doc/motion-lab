<script setup lang="ts">
import { useRouter } from 'vue-router'

/** 页面顶部导航栏的展示配置 */
interface PageNavBarProps {
  // 当前页面名称，展示在导航栏中央
  title: string
}

defineProps<PageNavBarProps>()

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
  <VanNavBar
    class="page-nav-bar"
    :title="title"
    :border="false"
    safe-area-inset-top
  >
    <template #left>
      <VanButton
        class="page-nav-back-button"
        icon="arrow-left"
        aria-label="返回上一页"
        @click="handleBack"
      />
    </template>
    <template #right>
      <slot name="right" />
    </template>
  </VanNavBar>
</template>

<style scoped lang="scss">
.page-nav-bar {
  --van-nav-bar-height: 52px;
  --van-nav-bar-title-font-size: 18px;
  flex: 0 0 auto;

  :deep(.van-nav-bar__title) {
    font-weight: 600;
  }

  :deep(.van-nav-bar__left) {
    padding-inline: var(--page-nav-bar-left-padding, 0px);
  }
}

.page-nav-back-button {
  --van-button-default-background: transparent;
  --van-button-default-color: #007aff;
  --van-button-icon-size: 24px;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
}
</style>
