<script setup lang="ts">
import type { SlotPrize } from '../types'

/** 老虎机中奖弹窗的展示配置 */
interface LotteryResultDialogProps {
  // 三列停稳后揭晓的本轮中奖奖品
  prize: SlotPrize | null
  // 键盘触发或减少动态效果时取消大范围弹窗过渡
  reduceMotion: boolean
}

const props = defineProps<LotteryResultDialogProps>()
const show = defineModel<boolean>('show', { required: true })
</script>

<template>
  <div class="slot-result-dialog-host">
    <VanDialog
      v-model:show="show"
      class="slot-result-dialog"
      title="恭喜你，抽中了！"
      :aria-label="`恭喜你，抽中了${props.prize?.name ?? ''}`"
      theme="round-button"
      confirm-button-text="收下好运"
      confirm-button-color="#007aff"
      :close-on-click-overlay="false"
      :duration="props.reduceMotion ? 0 : 0.25"
    >
      <div v-if="props.prize" class="slot-result-content">
        <VanImage
          class="slot-result-image"
          :src="props.prize.image"
          :alt="props.prize.name"
          fit="contain"
          block
        >
          <template #error>
            <div class="slot-result-fallback">
              <VanIcon name="gift-o" size="36" />
              <span>{{ props.prize.name }}</span>
            </div>
          </template>
        </VanImage>
      </div>
    </VanDialog>
  </div>
</template>

<style scoped lang="scss">
.slot-result-dialog-host {
  :deep(.slot-result-dialog) {
    --van-dialog-width: 300px;
    --van-dialog-radius: 24px;
    --van-dialog-header-font-weight: 650;
    --van-dialog-header-padding-top: 28px;
    font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
  }
}

.slot-result-content {
  display: flex;
  justify-content: center;
  padding: 12px 24px 20px;
}

.slot-result-image {
  --van-image-loading-background: transparent;
  --van-image-error-background: transparent;
  width: 180px;
  height: 180px;
}

.slot-result-fallback {
  display: flex;
  height: 100%;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
  font-size: 16px;
}
</style>
