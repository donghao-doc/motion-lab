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
// 各阶段按相同比例放慢，下一列在前列加速到一半时启动，整轮约 7 秒
const reelTiming = {
  duration: 5500,
  stagger: 750,
  acceleration: 1500,
  deceleration: 2250,
}
const ready = ref(false)
const loadedImages = new Set<string>()
const activeAnimations = new Set<Animation>()
const rotations = [0, 0, 0]
let surfaceReady = false
let failed = false
let running = false
let disposed = false
let motionPreference: MediaQueryList | undefined

/** 素材未完整加载前，不向页面开放抽奖 */
function handleImageReady(prizeId?: string) {
  if (prizeId) loadedImages.add(prizeId)
  else surfaceReady = true

  if (!failed && !ready.value && surfaceReady && loadedImages.size === slotPrizes.length) {
    ready.value = true
    emit('ready')
  }
}

/** 同一批图片只提示一次失败，重试时由页面重新挂载拨轮 */
function handleImageError() {
  if (failed) return
  failed = true
  ready.value = false
  emit('error')
}

/** 后移圆柱并施加轴向内倾，使两侧奖品随轨道收弧且保持中央落点不变 */
function getRotorTransform(angle: number) {
  return [
    'rotateY(var(--reel-tilt))',
    'translateZ(calc(-1 * var(--reel-radius)))',
    `rotateX(${angle}deg)`,
  ].join(' ')
}

/**
 * 生成加速、匀速和减速关键帧，使起步柔和且各阶段速度连续
 * @see https://github.com/ai/easings.net/blob/master/src/easings.yml
 */
function createSpinKeyframes(start: number, end: number): Keyframe[] {
  const { duration, acceleration, deceleration } = reelTiming
  const cruiseDuration = duration - acceleration - deceleration

  // Quad 曲线在衔接匀速段的一端斜率为 2，以半速折算对应转角
  const peakSpeed = (start - end) / (cruiseDuration + (acceleration + deceleration) / 2)
  const accelerationEnd = start - peakSpeed * acceleration / 2
  const decelerationStart = end + peakSpeed * deceleration / 2

  return [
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

  try {
    await Promise.all(elements.map(async (element, columnIndex) => {
      const start = rotations[columnIndex] ?? 0
      const target = -(targetIndices[columnIndex] ?? 0) * angleStep
      const remainingAngle = ((start - target) % 360 + 360) % 360
      const end = start - 360 * 5 - remainingAngle
      const finalTransform = getRotorTransform(target)

      if (reduceMotion || typeof element.animate !== 'function') {
        element.style.transform = finalTransform
        rotations[columnIndex] = target
        return
      }

      const animation = element.animate(
        createSpinKeyframes(start, end),
        {
          duration: reelTiming.duration,
          delay: columnIndex * reelTiming.stagger,
          easing: 'linear',
          fill: 'both',
        },
      )
      activeAnimations.add(animation)

      try {
        await animation.finished
        if (disposed) return
        // 完整圈归零后视觉位置不变，避免连续抽奖累计过大的旋转角度
        element.style.transform = finalTransform
        rotations[columnIndex] = target
      } finally {
        animation.cancel()
        activeAnimations.delete(animation)
      }
    }))
  } catch (error) {
    activeAnimations.forEach((animation) => animation.cancel())
    if (!disposed) {
      elements.forEach((element, index) => {
        const angle = previousRotations[index] ?? 0
        rotations[index] = angle
        element.style.transform = getRotorTransform(angle)
      })
    }
    throw error
  } finally {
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
  activeAnimations.forEach((animation) => animation.cancel())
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
      @load="handleImageReady()"
      @error="handleImageError"
    />
    <div class="slot-machine-selection" aria-hidden="true" />
    <div class="slot-machine-windows" :class="{ 'is-loading': !ready }" aria-hidden="true">
      <div v-for="(prizes, columnIndex) in reels" :key="columnIndex" class="slot-reel-window">
        <div class="slot-reel-scene">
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
                @load="handleImageReady(prize.id)"
                @error="handleImageError"
              />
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
  overflow: hidden;
  mask-image: linear-gradient(
    to bottom,
    transparent 3%,
    #0009 12%,
    #000 34%,
    #000 68%,
    #0006 88%,
    transparent 97%
  );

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
}

.slot-reel-rotor {
  position: absolute;
  top: calc(50% - 36px);
  width: 100%;
  height: 72px;
  transform:
    rotateY(var(--reel-tilt))
    translateZ(calc(-1 * var(--reel-radius)))
    rotateX(0deg);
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
