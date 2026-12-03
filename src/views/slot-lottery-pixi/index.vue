<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue'
import PageNavBar from '@/components/PageNavBar.vue'
import LotteryReels from './components/PixiLotteryReels.vue'
import LotteryResultDialog from '@/views/slot-lottery/components/LotteryResultDialog.vue'
import { slotPrizes } from '@/views/slot-lottery/prizes'
import type { SlotPrize } from '@/views/slot-lottery/types'

const reels = useTemplateRef<InstanceType<typeof LotteryReels>>('reels')
const machineKey = ref(0)
const machineReady = ref(false)
const imageFailed = ref(false)
const remainingChances = ref(3)
const spinning = ref(false)
const result = shallowRef<SlotPrize | null>(null)
const showResult = ref(false)
const reduceMotion = ref(false)
const drawDisabled = computed(() =>
  spinning.value || showResult.value ||
  (!machineReady.value && !imageFailed.value) || remainingChances.value === 0,
)
const buttonText = computed(() => {
  if (imageFailed.value) return '重新加载'
  if (!machineReady.value) return '加载中'
  if (spinning.value) return '好运转动中'
  if (remainingChances.value === 0) return '次数已用完'
  return '开始抽奖'
})
const resultAnnouncement = computed(() => {
  if (spinning.value) return '正在抽奖，请等待三列拨轮停稳'
  if (imageFailed.value) return '抽奖区域加载失败，请点击重新加载'
  return result.value ? `本轮抽中${result.value.name}` : ''
})
let disposed = false

/** 本地演示先锁定结果，再让三列独立停到同一奖品 */
async function handleDraw(event: MouseEvent) {
  if (drawDisabled.value) return

  if (imageFailed.value) {
    imageFailed.value = false
    machineReady.value = false
    machineKey.value += 1
    return
  }

  if (!reels.value) return
  const selectedPrize = slotPrizes[Math.floor(Math.random() * slotPrizes.length)]
  if (!selectedPrize) return

  reduceMotion.value = event.detail === 0 ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  spinning.value = true
  remainingChances.value -= 1

  try {
    await reels.value.spinTo(selectedPrize.id, reduceMotion.value)
    if (disposed) return
    result.value = selectedPrize
    showResult.value = true
  } catch {
    if (disposed) return
    // 未完成开奖时返还本次机会，避免动画异常消耗次数
    remainingChances.value += 1
    showFailToast('这次没转成功，请再试一次')
  } finally {
    if (!disposed) spinning.value = false
  }
}

/** 素材或渲染器失败后保留重试入口，避免按钮永久停留在加载状态 */
function handleMachineError() {
  machineReady.value = false
  imageFailed.value = true
  showFailToast('抽奖区域加载失败，请点击重新加载')
}

onBeforeUnmount(() => {
  disposed = true
})
</script>

<template>
  <div class="slot-lottery-page">
    <PageNavBar class="slot-lottery-nav" title="老虎机抽奖（PixiJS版）" />

    <section class="slot-lottery-content" aria-labelledby="slot-lottery-title">
      <h1 id="slot-lottery-title" class="slot-lottery-title">今天，好运当头。</h1>
      <LotteryReels
        :key="machineKey"
        ref="reels"
        class="slot-lottery-machine"
        :spinning="spinning"
        @ready="machineReady = true"
        @error="handleMachineError"
      />

      <div class="slot-lottery-actions">
        <VanButton
          class="slot-draw-button"
          type="primary"
          :disabled="drawDisabled"
          :aria-busy="spinning"
          :aria-label="`${buttonText}，剩余 ${remainingChances} 次`"
          block
          @click="handleDraw"
        >
          <span class="slot-draw-content">
            <span class="slot-draw-label">{{ buttonText }}</span>
            <span class="slot-draw-chances">剩余 {{ remainingChances }} 次</span>
          </span>
        </VanButton>

        <div class="slot-lottery-links">
          <span class="slot-lottery-link">
            <VanIcon name="gift-o" aria-hidden="true" />
            <span>奖品一览</span>
          </span>
          <span class="slot-lottery-link">
            <VanIcon name="bag-o" aria-hidden="true" />
            <span>我的奖品</span>
          </span>
        </div>
      </div>
      <p class="slot-result-announcement" role="status" aria-atomic="true">
        {{ resultAnnouncement }}
      </p>
    </section>

    <LotteryResultDialog v-model:show="showResult" :prize="result" :reduce-motion="reduceMotion" />
  </div>
</template>

<style scoped lang="scss">
.slot-lottery-page {
  --van-primary-color: #007aff;
  --van-nav-bar-background: transparent;
  --van-nav-bar-title-text-color: #101012;
  // 1px 不参与视口换算，使窄屏主操作仍保留 44px 的最小点击区域
  --slot-touch-unit: 1px;
  min-height: 100svh;
  overflow: hidden;
  background: #f5f6fb;
  color: #101012;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
  -webkit-tap-highlight-color: transparent;
}

.slot-lottery-nav {
  --page-nav-bar-left-padding: 4px;

  :deep(.page-nav-back-button) {
    min-width: calc(44 * var(--slot-touch-unit));
    min-height: calc(44 * var(--slot-touch-unit));
  }
}

.slot-lottery-content {
  display: flex;
  align-items: center;
  flex-direction: column;
  padding: 24px 0 calc(40px + env(safe-area-inset-bottom));
}

.slot-lottery-title {
  align-self: stretch;
  margin: 0 18px;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -1.1px;
  line-height: 42px;
}

.slot-lottery-machine {
  margin-top: 10px;
}

.slot-lottery-actions {
  box-sizing: border-box;
  width: 100%;
  margin-top: 37px;
  padding-inline: 13px;
}

.slot-draw-button {
  --van-button-primary-background: #007aff;
  --van-button-primary-border-color: transparent;
  --van-button-default-height: 44px;
  --van-button-radius: 16px;
  --van-button-disabled-opacity: 0.5;
  min-height: calc(44 * var(--slot-touch-unit));
  padding: 0 12px;
  transition: transform 100ms cubic-bezier(0.23, 1, 0.32, 1);

  &[aria-busy='true'] {
    opacity: 1;
  }

  &:active:not(:disabled) {
    transform: scale(0.98);
  }

  &:focus-visible {
    outline: 2px solid #0059c7;
    outline-offset: 4px;
  }
}

.slot-draw-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  white-space: nowrap;
}

.slot-draw-label {
  font-size: 22px;
  font-weight: 650;
  line-height: 28px;
}

.slot-draw-chances {
  padding-left: 16px;
  border-left: 1px solid rgb(255 255 255 / 75%);
  font-size: 15px;
  font-weight: 500;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
}

.slot-lottery-links {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 60px;
  margin-top: 20px;
  color: #007aff;
}

.slot-lottery-link {
  display: inline-flex;
  min-height: 24px;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  font-weight: 600;
  line-height: 24px;

  :deep(.van-icon) {
    font-size: 22px;
  }
}

.slot-result-announcement {
  position: absolute;
  overflow: hidden;
  width: 1px;
  height: 1px;
  margin: 0;
  padding: 0;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .slot-draw-button {
    transition: none;

    &:active:not(:disabled) {
      transform: none;
    }
  }
}
</style>
