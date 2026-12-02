<script setup lang="ts">
import { computed } from 'vue'
import type { LotteryPrize } from '../types'

/** 中奖结果弹窗的展示数据 */
interface LotteryResultDialogProps {
  // 本轮抽奖结果，尚未抽奖时为空
  result: LotteryPrize | null
}

const props = defineProps<LotteryResultDialogProps>()

// 与页面同步弹窗状态，关闭后允许继续使用剩余机会
const show = defineModel<boolean>('show', { required: true })
const title = computed(() => props.result?.isEmpty ? '好运还在路上' : '恭喜你，抽中了！')
</script>

<template>
  <div class="lottery-result-dialog">
    <VanDialog
      v-model:show="show"
      :title="title"
      :aria-label="title"
      theme="round-button"
      confirm-button-color="#007aff"
      :confirm-button-text="result?.isEmpty ? '知道了' : '收下好运'"
    >
      <div v-if="result" class="lottery-result" role="status">
        <span class="result-symbol" :class="{ 'is-empty': result.isEmpty }">
          <VanIcon :name="result.isEmpty ? 'smile-o' : 'gift-o'" size="34" />
        </span>
        <strong class="result-name">{{ result.name }}</strong>
      </div>
    </VanDialog>
  </div>
</template>

<style scoped lang="scss">
.lottery-result-dialog {
  --van-dialog-width: 311px;
  --van-dialog-font-size: 18px;
  --van-dialog-radius: 24px;
  --van-dialog-header-font-weight: 600;
  --van-dialog-has-title-message-text-color: #73737b;
  --van-dialog-round-button-height: 46px;
  color: #111113;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.lottery-result {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 18px;
  padding: 25px 20px 30px;
}

.result-symbol {
  display: flex;
  width: 72px;
  height: 72px;
  align-items: center;
  justify-content: center;
  border-radius: 22px;
  background: #edf4ff;
  color: #007aff;

  &.is-empty {
    background: #f0f5ed;
    color: #6f9562;
  }
}

.result-name {
  max-width: 100%;
  font-size: 25px;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
</style>
