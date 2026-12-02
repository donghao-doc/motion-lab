<script setup lang="ts">
import { computed } from 'vue'
import type { LotteryPrize } from '../types'

/** 抽奖结果弹窗的展示数据及动态效果偏好 */
interface LotteryResultDialogProps {
  // 本轮抽奖结果，尚未揭晓时为 null
  prize: LotteryPrize | null
  // 键盘操作或减少动态效果偏好下关闭弹窗过渡
  reduceMotion?: boolean
}

const props = withDefaults(defineProps<LotteryResultDialogProps>(), {
  reduceMotion: false,
})
const show = defineModel<boolean>('show', { required: true })
const resultTitle = computed(() => props.prize?.isEmpty ? '好运还在路上' : '恭喜你，抽中了！')
</script>

<template>
  <div class="grid-result-dialog-host">
    <VanDialog
      v-model:show="show"
      class="grid-result-dialog"
      :class="{ 'is-reduced-motion': props.reduceMotion }"
      :title="resultTitle"
      :aria-label="resultTitle"
      theme="round-button"
      confirm-button-color="#007aff"
      :confirm-button-text="props.prize?.isEmpty ? '知道了' : '收下好运'"
      :close-on-click-overlay="false"
      :duration="props.reduceMotion ? 0 : 0.25"
    >
      <div v-if="props.prize" class="grid-result-content">
        <VanImage
          class="grid-result-image"
          :src="props.prize.image"
          :alt="props.prize.name"
          fit="contain"
          block
        >
          <template #error>
            <div class="grid-result-fallback">
              <VanIcon :name="props.prize.isEmpty ? 'smile-o' : 'gift-o'" size="36" />
              <span>{{ props.prize.name }}</span>
            </div>
          </template>
        </VanImage>
      </div>
    </VanDialog>
  </div>
</template>

<style scoped lang="scss">
// 保留原生宿主元素，使 scoped 选择器能够穿透 Vant 弹窗的多层组件根节点
.grid-result-dialog-host {
  :deep(.grid-result-dialog) {
    --van-dialog-width: 300px;
    --van-dialog-radius: 24px;
    --van-dialog-header-font-weight: 650;
    --van-dialog-header-padding-top: 28px;
    --van-dialog-transition: 250ms;
    font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;

    &.van-dialog-bounce-enter-from {
      transform: translate3d(0, -50%, 0) scale(0.96);
    }

    &.is-reduced-motion {
      --van-dialog-transition: 0s;
    }
  }
}

.grid-result-content {
  display: flex;
  justify-content: center;
  padding: 12px 24px 20px;
}

.grid-result-image {
  --van-image-loading-background: transparent;
  --van-image-error-background: transparent;
  width: 170px;
  height: 190px;
}

.grid-result-fallback {
  display: flex;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  height: 100%;
  color: #161618;
  font-size: 13px;
}

@media (prefers-reduced-motion: reduce) {
  .grid-result-dialog-host {
    :deep(.grid-result-dialog) {
      --van-dialog-transition: 0s;
    }
  }
}
</style>
