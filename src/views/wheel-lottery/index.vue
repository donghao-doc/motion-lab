<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import headingCloverUrl from '../../assets/wheel-lottery/heading-clover.png'
import LotteryWheel from './LotteryWheel.vue'

/** 本地抽奖体验中的奖品，与转盘图片的顺时针顺序对应 */
interface LotteryPrize {
  // 弹窗展示的奖品名称，与转盘内文案保持一致
  name: string
  // 未中奖扇区使用独立的结果提示
  isEmpty?: boolean
}

// 数组索引即扇区索引，第一个奖品初始位于顶部指针下方
const prizes: LotteryPrize[] = [
  { name: '无线耳机' },
  { name: '一杯咖啡' },
  { name: '惊喜盲盒' },
  { name: '10元礼券' },
  { name: '100积分' },
  { name: '下次好运', isEmpty: true },
]

const router = useRouter()
const wheel = useTemplateRef<InstanceType<typeof LotteryWheel>>('wheel')
const remainingChances = ref(3)
const wheelReady = ref(false)
const spinning = ref(false)
const showResult = ref(false)
const result = shallowRef<LotteryPrize | null>(null)
const buttonText = computed(() => {
  if (!wheelReady.value) return '加载转盘中'
  return remainingChances.value > 0 ? '开始抽奖' : '今日次数已用完'
})
const resultTitle = computed(() => result.value?.isEmpty ? '好运还在路上' : '恭喜你，抽中了！')
const drawDisabled = computed(() =>
  !wheelReady.value || showResult.value || (remainingChances.value === 0 && !spinning.value),
)
let disposed = false

/** 返回上一页，直接进入抽奖页面时回到首页 */
function handleBack() {
  if (router.options.history.state.back) {
    router.back()
    return
  }

  void router.replace({ name: 'home' })
}

/** 锁定本轮操作，转盘停止后再展示对应结果 */
async function handleDraw(event: MouseEvent) {
  if (
    spinning.value ||
    showResult.value ||
    !wheelReady.value ||
    remainingChances.value <= 0 ||
    !wheel.value
  ) return

  const prizeIndex = Math.floor(Math.random() * prizes.length)
  const selectedPrize = prizes[prizeIndex]
  if (!selectedPrize) return

  spinning.value = true
  remainingChances.value -= 1

  try {
    await wheel.value.spinTo(prizeIndex, event.detail === 0)
    if (disposed) return

    result.value = selectedPrize
    showResult.value = true
  } catch {
    if (disposed) return

    // 旋转未正常结束时返还本次机会，避免用户无结果地损失次数
    remainingChances.value += 1
    showFailToast('这次没转成功，请再试一次')
  } finally {
    spinning.value = false
  }
}

/** 图片未加载成功时说明当前无法抽奖 */
function handleWheelError() {
  wheelReady.value = false
  showFailToast('转盘加载失败，请刷新重试')
}

onBeforeUnmount(() => {
  disposed = true
})
</script>

<template>
  <div class="lottery-page">
    <VanNavBar
      class="lottery-nav"
      title="转盘抽奖"
      :border="false"
      safe-area-inset-top
    >
      <template #left>
        <VanButton
          class="back-button"
          icon="arrow-left"
          aria-label="返回上一页"
          @click="handleBack"
        />
      </template>
    </VanNavBar>

    <section class="lottery-content" aria-labelledby="lottery-title">
      <h1 id="lottery-title" class="lottery-title">
        <span>今天，</span>
        <span class="lottery-title-line">
          会有好事发生。
          <img
            class="heading-clover"
            :src="headingCloverUrl"
            alt=""
            width="320"
            height="384"
          />
        </span>
      </h1>

      <LotteryWheel
        ref="wheel"
        class="lottery-draw"
        :spinning="spinning"
        @ready="wheelReady = true"
        @error="handleWheelError"
      />

      <div class="lottery-actions">
        <p class="lottery-chances" aria-live="polite" aria-atomic="true">
          今日剩余 <strong>{{ remainingChances }}</strong> 次
        </p>
        <VanButton
          class="draw-button"
          type="primary"
          block
          :loading="spinning"
          loading-text="好运转动中…"
          :disabled="drawDisabled"
          :text="buttonText"
          @click="handleDraw"
        />
      </div>
    </section>

    <VanDialog
      v-model:show="showResult"
      class="lottery-dialog"
      :title="resultTitle"
      :aria-label="resultTitle"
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
.lottery-page {
  --van-primary-color: #007aff;
  --van-nav-bar-background: transparent;
  --van-nav-bar-height: 52px;
  --van-nav-bar-title-text-color: #161618;
  --van-nav-bar-title-font-size: 18px;
  display: flex;
  min-height: 100svh;
  flex-direction: column;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 10% 75%, #eceffa80, transparent 65%),
    linear-gradient(155deg, #f7f7fa, #f4f5f9);
  color: #111113;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  -webkit-tap-highlight-color: transparent;
}

.lottery-nav {
  flex: 0 0 auto;

  :deep(.van-nav-bar__title) {
    font-weight: 600;
  }

  :deep(.van-nav-bar__left) {
    padding-inline: 4px;
  }
}

.back-button {
  --van-button-default-background: transparent;
  --van-button-default-color: #007aff;
  --van-button-icon-size: 24px;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
}

.lottery-content {
  display: flex;
  flex: 1;
  align-items: center;
  flex-direction: column;
  padding-bottom: calc(36px + env(safe-area-inset-bottom));
}

.lottery-title {
  display: flex;
  align-self: stretch;
  flex-direction: column;
  margin: 27px 20px 0;
  font-size: 36px;
  font-weight: 700;
  letter-spacing: -1.5px;
  line-height: 1.25;
}

.lottery-title-line {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.heading-clover {
  width: 50px;
  height: 60px;
  flex: 0 0 auto;
  // 抵消素材透明留白对行高的影响，让叶片与标题视觉对齐
  margin-block: -9px;
  object-fit: contain;
}

.lottery-draw {
  margin-top: 22px;
}

.lottery-actions {
  display: flex;
  box-sizing: border-box;
  width: 100%;
  align-items: stretch;
  flex-direction: column;
  gap: 10px;
  margin-top: 15px;
  padding-inline: 16px;
}

.lottery-chances {
  display: flex;
  min-height: 37px;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin: 0;
  font-size: 18px;
  line-height: 1.3;

  strong {
    color: #007aff;
    font-size: 30px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
}

.draw-button {
  --van-button-primary-background: linear-gradient(110deg, #087fff, #0075fa);
  --van-button-primary-border-color: transparent;
  --van-button-radius: 14px;
  --van-button-default-height: 52px;
  --van-button-normal-font-size: 20px;
  --van-button-disabled-opacity: 0.45;
  flex: 0 0 auto;
  font-weight: 600;
  transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1);

  &:active:not(:disabled) {
    transform: scale(0.98);
  }

  &:focus-visible {
    outline: 2px solid #0059c7;
    outline-offset: 4px;
  }
}

.lottery-page :deep(.lottery-dialog) {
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

@media (prefers-reduced-motion: reduce) {
  .draw-button {
    transition: none;

    &:active:not(:disabled) {
      transform: none;
    }
  }
}
</style>
