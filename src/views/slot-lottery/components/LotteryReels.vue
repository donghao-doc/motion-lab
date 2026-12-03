<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import surfaceUrl from '@/assets/slot-lottery/reel-surface.png'
import { createReelPrizes, slotPrizes } from '../prizes'

/** 三列拨轮的运行状态 */
interface LotteryReelsProps {
  // 页面已锁定本轮抽奖时，向辅助技术说明正在开奖
  spinning: boolean
}

defineProps<LotteryReelsProps>()
const emit = defineEmits<{
  // 所有奖品素材和拨轮底图就绪，可以开始抽奖
  ready: []
  // 图片加载失败，由页面提供重试入口
  error: []
}>()

const rotors = useTemplateRef<HTMLElement[]>('rotors')
const reels = [0, 1, 2].map(createReelPrizes)
const angleStep = 360 / (reels[0]?.length ?? 20)
// 整轮共 5 秒，通过减少匀速圈数和列间等待缩短，不压缩加减速过程
const reelTiming = {
  duration: 5000,
  turns: 2,
}
// 保留原有速度基准，缩短时长时减少圈数，而不是加快转动
const referenceMotion = {
  acceleration: 1500,
  deceleration: 2250,
  cruise: 1750,
  turns: 3,
}
const ready = ref(false)
const loadedImages = new Set<string>()
const decodingImages = new Set<string>()
const activeAnimations = new Set<Animation>()
const rotations = [0, 0, 0]
let failed = false
let running = false
let disposed = false
let motionPreference: MediaQueryList | undefined

/** 预先解码每种素材，避免背面的奖品首次转到前方时才触发解码 */
async function handleImageReady(event: Event, prizeId = 'surface') {
  if (disposed || failed || loadedImages.has(prizeId) || decodingImages.has(prizeId)) return
  const image = event.currentTarget
  decodingImages.add(prizeId)

  try {
    if (image instanceof HTMLImageElement && typeof image.decode === 'function') {
      await image.decode()
    }
    if (disposed || failed) return

    loadedImages.add(prizeId)
    if (!ready.value && loadedImages.size === slotPrizes.length + 1) {
      ready.value = true
      emit('ready')
    }
  } catch {
    if (!disposed) handleImageError()
  } finally {
    decodingImages.delete(prizeId)
  }
}

/** 同一批图片只提示一次失败，重试时由页面重新挂载拨轮 */
function handleImageError() {
  if (failed || disposed) return
  failed = true
  ready.value = false
  emit('error')
}

/** 动态层只插值旋转角度，弧度和随视口变化的半径交由固定父层处理 */
function getRotorTransform(angle: number) {
  return `rotateX(${angle}deg)`
}

/** 整轮结束后统一释放动画，避免前列停稳时单独拆除合成层 */
function clearAnimations() {
  activeAnimations.forEach((animation) => animation.cancel())
  activeAnimations.clear()
}

/**
 * 保留原有加减速时长和完整速度曲线，只移除一整圈对应的匀速时间
 * @see https://github.com/ai/easings.net/blob/master/src/easings.yml
 */
function createSpinKeyframes(start: number, end: number, remainingAngle: number) {
  const referenceRampDuration = referenceMotion.acceleration + referenceMotion.deceleration
  // Quad 曲线在衔接匀速段的一端斜率为 2，以半速折算对应转角
  const peakSpeed = (360 * referenceMotion.turns + remainingAngle)
    / (referenceMotion.cruise + referenceRampDuration / 2)
  const { acceleration, deceleration } = referenceMotion
  const removedAngle = 360 * (referenceMotion.turns - reelTiming.turns)
  const cruiseDuration = referenceMotion.cruise - removedAngle / peakSpeed
  const duration = acceleration + cruiseDuration + deceleration
  const accelerationEnd = start - peakSpeed * acceleration / 2
  const decelerationStart = end + peakSpeed * deceleration / 2

  const keyframes: Keyframe[] = [
    {
      transform: getRotorTransform(start),
      offset: 0,
      easing: 'cubic-bezier(0.11, 0, 0.5, 0)',
    },
    {
      transform: getRotorTransform(accelerationEnd),
      offset: acceleration / duration,
      easing: 'linear',
    },
    {
      transform: getRotorTransform(decelerationStart),
      offset: 1 - deceleration / duration,
      easing: 'cubic-bezier(0.5, 1, 0.89, 1)',
    },
    {
      transform: getRotorTransform(end),
      offset: 1,
    },
  ]
  return { keyframes, duration }
}

/** 根据每列实际转动时长安排启动，确保从左到右启动、停稳，最后一列在第 5 秒结束 */
function createSpinDelays(durations: number[]) {
  const [first = 0, middle = 0, last = 0] = durations
  const lastDelay = reelTiming.duration - last
  // 中列开始时间同时受启动顺序和停止顺序约束，取合法区间中点
  const earliestMiddle = Math.max(0, first - middle)
  const latestMiddle = Math.min(lastDelay, reelTiming.duration - middle)
  return [0, (earliestMiddle + latestMiddle) / 2, lastDelay]
}

/** 页面进入后台或用户开启减少动态效果时，直接完成本轮动画 */
function finishActiveAnimations() {
  if (document.hidden || motionPreference?.matches) {
    activeAnimations.forEach((animation) => animation.finish())
  }
}

/** 三列从左到右依次启动并停在同一奖品；异常时恢复本轮开始前的位置 */
async function spinTo(prizeId: string, instant = false) {
  const elements = rotors.value
  if (!ready.value || !elements || elements.length !== 3 || running) {
    throw new Error('拨轮尚未就绪')
  }

  const targetIndices = reels.map((prizes) => prizes.findIndex((prize) => prize.id === prizeId))
  if (targetIndices.some((index) => index < 0)) throw new Error('奖品不在当前奖池中')

  running = true
  const previousRotations = [...rotations]
  const reduceMotion = instant || motionPreference?.matches || document.hidden
  const plans = targetIndices.map((targetIndex, columnIndex) => {
    const start = rotations[columnIndex] ?? 0
    const target = -targetIndex * angleStep
    const remainingAngle = ((start - target) % 360 + 360) % 360
    const end = start - 360 * reelTiming.turns - remainingAngle
    return { target, ...createSpinKeyframes(start, end, remainingAngle) }
  })
  const delays = createSpinDelays(plans.map((plan) => plan.duration))

  try {
    await Promise.all(elements.map(async (element, columnIndex) => {
      const plan = plans[columnIndex]
      if (!plan) throw new Error('缺少拨轮动画计划')
      const { target, keyframes, duration } = plan
      const finalTransform = getRotorTransform(target)

      if (reduceMotion || typeof element.animate !== 'function') {
        element.style.transform = finalTransform
        rotations[columnIndex] = target
        return
      }

      const animation = element.animate(
        keyframes,
        {
          duration,
          delay: delays[columnIndex] ?? 0,
          easing: 'linear',
          fill: 'both',
        },
      )
      activeAnimations.add(animation)

      await animation.finished
      if (disposed) return
      // 停稳时保留填充效果，等所有列停稳后再统一将终态交还普通样式
      element.style.transform = finalTransform
      rotations[columnIndex] = target
    }))
  } catch (error) {
    clearAnimations()
    if (!disposed) {
      elements.forEach((element, index) => {
        const angle = previousRotations[index] ?? 0
        rotations[index] = angle
        element.style.transform = getRotorTransform(angle)
      })
    }
    throw error
  } finally {
    clearAnimations()
    running = false
  }
}

onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionPreference.addEventListener('change', finishActiveAnimations)
  document.addEventListener('visibilitychange', finishActiveAnimations)
})

onBeforeUnmount(() => {
  disposed = true
  clearAnimations()
  motionPreference?.removeEventListener('change', finishActiveAnimations)
  document.removeEventListener('visibilitychange', finishActiveAnimations)
})

defineExpose({ spinTo })
</script>

<template>
  <div class="slot-machine" :aria-busy="spinning || !ready">
    <img
      class="slot-machine-surface"
      :src="surfaceUrl"
      alt=""
      width="960"
      height="924"
      draggable="false"
      @load="handleImageReady($event)"
      @error="handleImageError"
    />
    <div class="slot-machine-selection" aria-hidden="true" />
    <div class="slot-machine-windows" :class="{ 'is-loading': !ready }" aria-hidden="true">
      <div v-for="(prizes, columnIndex) in reels" :key="columnIndex" class="slot-reel-window">
        <div class="slot-reel-scene">
          <div class="slot-reel-drum">
            <div ref="rotors" class="slot-reel-rotor">
              <div
                v-for="(prize, index) in prizes"
                :key="`${prize.id}-${index}`"
                class="slot-reel-face"
                :style="{ transform: `rotateX(${index * angleStep}deg) translateZ(var(--reel-radius))` }"
                :data-prize-id="prize.id"
              >
                <img
                  class="slot-reel-prize"
                  :src="prize.image"
                  alt=""
                  width="384"
                  height="384"
                  draggable="false"
                  decoding="async"
                  @load="handleImageReady($event, prize.id)"
                  @error="handleImageError"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <VanLoading v-if="!ready && !failed" class="slot-machine-loading" color="#007aff" />
  </div>
</template>

<style scoped lang="scss">
.slot-machine {
  // 20 个面片以 18 度间隔排列，半径由 72px 面片高度除以 2tan(9°) 得出
  // 缩小圆柱的可见跨度，使上下奖品在轨道内部完成渐隐
  --reel-radius: 227.29505px;
  position: relative;
  width: calc(100% - 26px);
  height: 366px;
  isolation: isolate;

  // 渐隐覆盖整个轨道，避免被内部圆角裁切后露出底图的灰色边缘
  &::after {
    position: absolute;
    z-index: 3;
    background: linear-gradient(
      to bottom,
      #f5f6fb 10%,
      rgb(245 246 251 / 40%) 18%,
      transparent 36%,
      transparent 65%,
      rgb(245 246 251 / 60%) 82%,
      #f5f6fb 90%
    );
    content: '';
    inset: 0;
    pointer-events: none;
  }
}

.slot-machine-surface {
  position: absolute;
  width: 100%;
  height: 100%;
  inset: 0;
  pointer-events: none;
  user-select: none;
}

.slot-machine-selection {
  position: absolute;
  z-index: 1;
  top: calc(50% - 39px);
  right: 0;
  left: 0;
  box-sizing: border-box;
  height: 78px;
  border: 1px solid rgb(255 255 255 / 85%);
  border-radius: 17px;
  background: rgb(0 122 255 / 9%);
  pointer-events: none;
}

.slot-machine-windows {
  position: absolute;
  z-index: 2;
  display: grid;
  overflow: hidden;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  // 裁切窗口收进底图轨道，统一限制三列透视面片的可见边界
  inset: 28px 8px;
  border-radius: 18% / 32%;
  opacity: 1;

  &.is-loading {
    opacity: 0;
  }
}

.slot-reel-window {
  --reel-tilt: 0deg;

  // 绕纵轴对称内倾后，远离正面的面片随深度向各自轨道内侧收拢
  &:first-child {
    --reel-tilt: -24deg;
  }

  &:last-child {
    --reel-tilt: 24deg;
  }
}

.slot-reel-scene {
  position: relative;
  height: 100%;
  perspective: 1600px;
  transform-style: preserve-3d;
}

.slot-reel-drum {
  position: absolute;
  top: calc(50% - 36px);
  width: 100%;
  height: 72px;
  transform:
    rotateY(var(--reel-tilt))
    translateZ(calc(-1 * var(--reel-radius)));
  transform-style: preserve-3d;
}

.slot-reel-rotor {
  position: absolute;
  width: 100%;
  height: 100%;
  transform: rotateX(0deg);
  transform-style: preserve-3d;
}

.slot-reel-face {
  position: absolute;
  display: flex;
  height: 72px;
  align-items: center;
  justify-content: center;
  backface-visibility: hidden;
  inset: 0;
}

.slot-reel-prize {
  display: block;
  width: 80px;
  height: 80px;
  max-width: none;
  pointer-events: none;
  user-select: none;
}

.slot-machine-loading {
  position: absolute;
  z-index: 3;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
</style>
