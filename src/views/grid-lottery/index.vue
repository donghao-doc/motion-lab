<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import earbudsUrl from '@/assets/grid-lottery/prize-earbuds.png'
import coffeeUrl from '@/assets/grid-lottery/prize-coffee.png'
import voucherUrl from '@/assets/grid-lottery/prize-voucher.png'
import points100Url from '@/assets/grid-lottery/prize-points-100.png'
import mysteryBoxUrl from '@/assets/grid-lottery/prize-mystery-box.png'
import membershipUrl from '@/assets/grid-lottery/prize-membership.png'
import goodLuckUrl from '@/assets/grid-lottery/prize-good-luck.png'
import points50Url from '@/assets/grid-lottery/prize-points-50.png'
import { createDrawSequence } from './draw-sequence'

/** 本地抽奖奖品，图案及名称已合并在透明图片中 */
interface LotteryPrize {
  // 用于图片替代文本、结果播报及弹窗标题的奖品名称
  name: string
  // 已生成的透明奖品图片地址
  image: string
  // 标识未中奖格，使用对应的结果文案
  isEmpty?: boolean
}

// 从左上角开始按顺时针排列，与轮转路径共用同一索引
const prizes: LotteryPrize[] = [
  { name: '无线耳机', image: earbudsUrl },
  { name: '一杯咖啡', image: coffeeUrl },
  { name: '10元礼券', image: voucherUrl },
  { name: '惊喜盲盒', image: mysteryBoxUrl },
  { name: '50积分', image: points50Url },
  { name: '下次好运', image: goodLuckUrl, isEmpty: true },
  { name: '会员体验', image: membershipUrl },
  { name: '100积分', image: points100Url },
]

// 按三行三列渲染，中央空位用于放置抽奖按钮
const gridPositions = [0, 1, 2, 7, null, 3, 6, 5, 4]
const router = useRouter()
const remainingChances = ref(3)
const activeIndex = ref(-1)
const spinning = ref(false)
const showResult = ref(false)
const reduceMotion = ref(false)
const result = shallowRef<LotteryPrize | null>(null)
const drawDisabled = computed(() =>
  spinning.value || showResult.value || remainingChances.value === 0,
)
const resultTitle = computed(() => result.value?.isEmpty ? '好运还在路上' : '恭喜你，抽中了！')
const announcement = computed(() => {
  if (spinning.value) return '正在抽奖，请稍候'
  if (result.value) return `${resultTitle.value} ${result.value.name}`
  return ''
})
let drawTimer: ReturnType<typeof setTimeout> | undefined

/** 返回上一页，直接进入页面时回到首页 */
function handleBack() {
  if (router.options.history.state.back) {
    router.back()
    return
  }

  void router.replace({ name: 'home' })
}

/** 先锁定本轮结果，再让外圈高亮减速停在对应奖品 */
function handleDraw(event: MouseEvent) {
  if (drawDisabled.value) return

  const targetIndex = Math.floor(Math.random() * prizes.length)
  const selectedPrize = prizes[targetIndex]
  if (!selectedPrize) return

  spinning.value = true
  result.value = null
  remainingChances.value -= 1
  reduceMotion.value = event.detail === 0 ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  /** 保留最终高亮后展示结果，弹窗关闭前不允许再次抽奖 */
  function finishDraw() {
    drawTimer = undefined
    activeIndex.value = targetIndex
    result.value = selectedPrize!
    spinning.value = false
    showResult.value = true
  }

  // 键盘操作及减少动态效果偏好使用直接揭晓，避免连续扫动高亮
  if (reduceMotion.value) {
    activeIndex.value = targetIndex
    drawTimer = setTimeout(finishDraw, 200)
    return
  }

  const sequence = createDrawSequence(activeIndex.value, targetIndex)
  let stepIndex = 0

  /** 每一步只更新一个高亮位置，最后一步停留结束后展示弹窗 */
  function advanceDraw() {
    const step = sequence[stepIndex]
    if (!step) {
      finishDraw()
      return
    }

    activeIndex.value = step.index
    stepIndex += 1
    drawTimer = setTimeout(advanceDraw, step.delay)
  }

  advanceDraw()
}

onBeforeUnmount(() => {
  // 离开页面时取消尚未完成的轮转，避免卸载后继续更新或弹窗
  clearTimeout(drawTimer)
})
</script>

<template>
  <div class="grid-lottery-page">
    <VanNavBar
      class="grid-lottery-nav"
      title="九宫格抽奖"
      :border="false"
      safe-area-inset-top
    >
      <template #left>
        <VanButton
          class="grid-back-button"
          icon="arrow-left"
          aria-label="返回上一页"
          @click="handleBack"
        />
      </template>
    </VanNavBar>

    <section class="grid-lottery-content" aria-labelledby="grid-lottery-title">
      <h1 id="grid-lottery-title" class="grid-lottery-title">
        <span>好运，</span>
        <span>就在这一格。</span>
      </h1>

      <div class="prize-grid" :aria-busy="spinning" aria-label="九宫格奖池">
        <template v-for="(position, cellIndex) in gridPositions" :key="cellIndex">
          <div
            v-if="position !== null"
            class="prize-cell"
            :class="{ 'is-active': activeIndex === position }"
            :data-prize="position"
          >
            <VanImage
              class="prize-image"
              :src="prizes[position]!.image"
              :alt="prizes[position]!.name"
              fit="contain"
              block
            >
              <template #error>
                <div class="prize-image-fallback">
                  <VanIcon name="photo-fail" size="28" />
                  <span>{{ prizes[position]!.name }}</span>
                </div>
              </template>
            </VanImage>
          </div>

          <VanButton
            v-else
            class="grid-draw-button"
            type="primary"
            :disabled="drawDisabled"
            :aria-label="remainingChances === 0 ? '今日次数已用完' : '开始抽奖'"
            @click="handleDraw"
          >
            <span v-if="spinning" class="grid-draw-label">
              <VanLoading color="white" size="22" />
              <span class="grid-draw-status">抽奖中</span>
            </span>
            <span v-else-if="remainingChances === 0" class="grid-draw-label">
              <VanIcon name="clock-o" size="22" />
              <span class="grid-draw-status">次数已用完</span>
            </span>
            <span v-else class="grid-draw-label">
              <VanIcon class="grid-draw-symbol" name="star" />
              <span>开始<br />抽奖</span>
            </span>
          </VanButton>
        </template>
      </div>

      <p class="grid-lottery-chances" aria-live="polite" aria-atomic="true">
        今日剩余 <strong>{{ remainingChances }}</strong> 次
      </p>
      <p class="grid-lottery-announcement" role="status">{{ announcement }}</p>

      <div class="grid-lottery-links">
        <span>我的奖品</span>
        <span class="grid-lottery-divider" aria-hidden="true" />
        <span>活动规则</span>
      </div>
    </section>

    <VanDialog
      v-model:show="showResult"
      class="grid-result-dialog"
      :class="{ 'is-reduced-motion': reduceMotion }"
      :title="resultTitle"
      :aria-label="resultTitle"
      theme="round-button"
      confirm-button-color="#007aff"
      :confirm-button-text="result?.isEmpty ? '知道了' : '收下好运'"
      :close-on-click-overlay="false"
      :duration="reduceMotion ? 0 : 0.25"
    >
      <div v-if="result" class="grid-result-content">
        <VanImage
          class="grid-result-image"
          :src="result.image"
          :alt="result.name"
          fit="contain"
          block
        >
          <template #error>
            <div class="prize-image-fallback">
              <VanIcon :name="result.isEmpty ? 'smile-o' : 'gift-o'" size="36" />
              <span>{{ result.name }}</span>
            </div>
          </template>
        </VanImage>
      </div>
    </VanDialog>
  </div>
</template>

<style scoped lang="scss">
.grid-lottery-page {
  --van-primary-color: #007aff;
  --van-nav-bar-height: 52px;
  --van-nav-bar-background: #fafafe;
  --van-nav-bar-title-text-color: #101012;
  --van-nav-bar-title-font-size: 18px;
  min-height: 100svh;
  background: #f5f6fb;
  color: #101012;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  -webkit-tap-highlight-color: transparent;
}

.grid-lottery-nav {
  :deep(.van-nav-bar__title) {
    font-weight: 600;
  }

  :deep(.van-nav-bar__left) {
    padding-inline: 0;
  }
}

.grid-back-button {
  --van-button-default-background: transparent;
  --van-button-default-color: #007aff;
  --van-button-icon-size: 24px;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
}

.grid-lottery-content {
  padding: 28px 16px calc(40px + env(safe-area-inset-bottom));
}

.grid-lottery-title {
  display: flex;
  flex-direction: column;
  margin: 0 0 28px;
  font-size: 36px;
  font-weight: 700;
  letter-spacing: -1.4px;
  line-height: 1.2;
}

.prize-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.prize-cell {
  position: relative;
  overflow: hidden;
  aspect-ratio: 9 / 10;
  border: 1px solid #e4e7f1;
  border-radius: 16px;
  background: #fff;

  &::after {
    position: absolute;
    z-index: 1;
    border: 2px solid #007aff;
    border-radius: inherit;
    background: #007aff0a;
    content: '';
    inset: 0;
    opacity: 0;
    pointer-events: none;
    transition: opacity 65ms linear;
  }

  &.is-active::after {
    opacity: 1;
  }

  // 生成素材的内容留白不同，按设计稿校准图案与文字的视觉尺寸
  &[data-prize='5'] .prize-image {
    transform: scale(0.88);
  }

  &[data-prize='6'] .prize-image {
    transform: scale(1.08);
  }

  &[data-prize='4'] .prize-image,
  &[data-prize='7'] .prize-image {
    transform: scale(0.92);
  }
}

.prize-image {
  --van-image-loading-background: transparent;
  --van-image-error-background: transparent;
  width: 100%;
  height: 100%;
}

.prize-image-fallback {
  display: flex;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  height: 100%;
  color: #161618;
  font-size: 13px;
}

.grid-draw-button {
  --van-button-primary-background: #007aff;
  --van-button-primary-border-color: transparent;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 0;
  border: 0;
  border-radius: 16px;
  transition: transform 100ms cubic-bezier(0.23, 1, 0.32, 1);

  &:active:not(:disabled) {
    transform: scale(0.97);
  }

  &:focus-visible {
    outline: 2px solid #0058bd;
    outline-offset: 3px;
  }

  &:disabled {
    opacity: 0.65;
  }
}

.grid-draw-label {
  display: flex;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  color: #fff;
  font-size: 28px;
  font-weight: 650;
  line-height: 1.1;
}

.grid-draw-symbol {
  font-size: 18px;
}

.grid-draw-status {
  font-size: 15px;
  font-weight: 600;
}

.grid-lottery-chances {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6px;
  margin: 20px 0 0;
  font-size: 18px;
  line-height: 1.4;

  strong {
    color: #007aff;
    font-size: 30px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }
}

.grid-lottery-announcement {
  position: absolute;
  overflow: hidden;
  width: 1px;
  height: 1px;
  margin: -1px;
  clip-path: inset(50%);
  white-space: nowrap;
}

.grid-lottery-links {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 36px;
  margin-top: 38px;
  color: #007aff;
  font-size: 16px;
  line-height: 24px;
}

.grid-lottery-divider {
  width: 1px;
  height: 15px;
  background: #c6cad8;
}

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

@media (prefers-reduced-motion: reduce) {
  .grid-draw-button {
    transition: none;

    &:active:not(:disabled) {
      transform: none;
    }
  }

  .prize-cell::after {
    transition: none;
  }

  :deep(.grid-result-dialog) {
    --van-dialog-transition: 0s;
  }
}
</style>
