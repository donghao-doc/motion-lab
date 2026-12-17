<script setup lang="ts">
import { onBeforeUnmount, useTemplateRef } from 'vue'
import { getImageUrl } from '@/config/assets'

const wheelImageUrl = getImageUrl('wheel-lottery/wheel-disc.png')
const pointerImageUrl = getImageUrl('wheel-lottery/pointer.png')

defineProps<{
  // 当前是否正在抽奖
  spinning: boolean
}>()

const emit = defineEmits<{
  // 转盘图片加载完成后允许开始抽奖
  ready: []
  // 图片加载失败时由页面提示重试
  error: []
}>()

const wheelImage = useTemplateRef<HTMLImageElement>('wheelImage')

// 六个扇区依次从正上方向顺时针排列，与图片中的奖品位置一致
const sectorCount = 6
let rotation = 0
let activeAnimation: Animation | undefined

/** 将指定扇区转到顶部，使用累计角度保证连续抽奖始终顺时针转动 */
async function spinTo(prizeIndex: number, instant = false) {
  const image = wheelImage.value
  if (!image) throw new Error('转盘尚未就绪')

  const targetAngle = (360 - prizeIndex * (360 / sectorCount)) % 360
  const remainingAngle = (targetAngle - (rotation % 360) + 360) % 360
  const nextRotation = rotation + 360 * 5 + remainingAngle
  const nextTransform = `rotate(${nextRotation}deg)`
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // 减少动态效果及键盘操作直接呈现结果，避免大面积持续旋转
  if (reduceMotion || instant) {
    image.style.transform = nextTransform
    rotation = nextRotation
    return
  }

  const animation = image.animate(
    [
      { transform: `rotate(${rotation}deg)` },
      { transform: nextTransform },
    ],
    {
      duration: 3600,
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
      fill: 'forwards',
    },
  )
  activeAnimation = animation

  try {
    await animation.finished
    image.style.transform = nextTransform
    rotation = nextRotation
  } finally {
    // 将终态交还普通样式，离开页面时也不会遗留活动动画
    animation.cancel()
    if (activeAnimation === animation) activeAnimation = undefined
  }
}

onBeforeUnmount(() => activeAnimation?.cancel())

defineExpose({ spinTo })
</script>

<template>
  <div class="lottery-wheel" :aria-busy="spinning">
    <img
      ref="wheelImage"
      class="wheel-disc"
      :src="wheelImageUrl"
      alt="幸运转盘：无线耳机、一杯咖啡、惊喜盲盒、10元礼券、100积分、下次好运"
      width="1600"
      height="1600"
      draggable="false"
      @load="emit('ready')"
      @error="emit('error')"
    />
    <img
      class="wheel-pointer"
      :src="pointerImageUrl"
      alt=""
      width="256"
      height="320"
      draggable="false"
    />
  </div>
</template>

<style scoped lang="scss">
.lottery-wheel {
  position: relative;
  display: flex;
  width: 360px;
  height: 360px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  // 投影由固定容器承载，方向不会随着整张转盘图片旋转
  filter: drop-shadow(0 9px 10px rgb(48 55 78 / 12%));
}

.wheel-disc {
  display: block;
  width: 100%;
  height: 100%;
  user-select: none;
}

.wheel-pointer {
  position: absolute;
  top: -7px;
  left: 50%;
  width: 38px;
  height: auto;
  pointer-events: none;
  transform: translateX(-50%);
  user-select: none;
}
</style>
