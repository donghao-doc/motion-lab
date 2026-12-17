<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { Application, Container, Graphics, ImageSource, PerspectiveMesh, Texture } from 'pixi.js'
import 'pixi.js/prepare'
import { getImageUrl } from '@/config/assets'
import { createReelPrizes, slotPrizes } from '../utils/prizes.ts'
import { createSpinPlans, sampleSpinAngle, spinDuration } from '../utils/motion.ts'
import type { ReelSpinPlan } from '../utils/motion.ts'

const surfaceUrl = getImageUrl('slot-lottery/reel-surface.png')

/** PixiJS 拨轮向页面提供的开奖状态 */
interface LotteryReelsProps {
  // 页面正在执行本轮抽奖，供辅助技术识别忙碌状态
  spinning: boolean
}

defineProps<LotteryReelsProps>()
const emit = defineEmits<{
  // 纹理已解码、上传并完成首帧绘制
  ready: []
  // 素材或渲染器初始化失败，由页面提供重试入口
  error: []
}>()

const host = useTemplateRef<HTMLDivElement>('host')
const ready = ref(false)
const failed = ref(false)
const reels = [0, 1, 2].map(createReelPrizes)
// 按 375px 设计稿计算投影坐标，缩放只作用于整个画布
const layout = {
  width: 349,
  height: 366,
  radius: 227.29505,
  perspective: 1600,
  prizeSize: 80,
  inset: 8,
}
const rotations = [0, 0, 0]
const textures = new Map<string, Texture>()
const meshes: PerspectiveMesh[][] = []
let app: Application | undefined
let observer: ResizeObserver | undefined
let motionPreference: MediaQueryList | undefined
let disposed = false
let plans: ReelSpinPlan[] | undefined
let startedAt = 0
let resolveSpin: (() => void) | undefined
let rejectSpin: ((error: Error) => void) | undefined

/** 以匿名跨域方式解码 COS 图片，允许 WebGL 将其用作拨轮纹理 */
async function loadDecodedImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = url
  await image.decode()
  return image
}

/** 将圆柱面片投影到屏幕，左右列以 24 度内倾形成弧形轨迹 */
function updateMeshes() {
  const halfSize = layout.prizeSize / 2
  const columnWidth = (layout.width - layout.inset * 2) / 3

  meshes.forEach((column, columnIndex) => {
    const tilt = (columnIndex - 1) * 24 * Math.PI / 180
    const sinTilt = Math.sin(tilt)
    const cosTilt = Math.cos(tilt)
    const centerX = layout.inset + columnWidth * (columnIndex + 0.5)

    column.forEach((mesh, index) => {
      const angle = (index * 18 + (rotations[columnIndex] ?? 0)) * Math.PI / 180
      const sinAngle = Math.sin(angle)
      const cosAngle = Math.cos(angle)
      mesh.visible = cosAngle > 0.1
      if (!mesh.visible) return

      // 先绕圆柱横轴旋转，再后移半径并内倾，使中央奖品保持居中
      const corners = [-halfSize, -halfSize, halfSize, -halfSize, halfSize, halfSize, -halfSize, halfSize]
      for (let corner = 0; corner < 8; corner += 2) {
        const x = corners[corner] ?? 0
        const y = corners[corner + 1] ?? 0
        const rotatedY = y * cosAngle - layout.radius * sinAngle
        const depth = y * sinAngle + layout.radius * cosAngle - layout.radius
        const tiltedX = x * cosTilt + depth * sinTilt
        const tiltedZ = -x * sinTilt + depth * cosTilt
        const scale = layout.perspective / (layout.perspective - tiltedZ)
        corners[corner] = centerX + tiltedX * scale
        corners[corner + 1] = layout.height / 2 + rotatedY * scale
      }

      mesh.setCorners(
        corners[0]!, corners[1]!,
        corners[2]!, corners[3]!,
        corners[4]!, corners[5]!,
        corners[6]!, corners[7]!,
      )
      mesh.zIndex = cosAngle
    })
  })
}

/** 按实际容器尺寸更新像素缓冲，转动中的角度和时间不随窗口缩放重置 */
function resizeCanvas() {
  const element = host.value
  if (!app || !element || disposed) return
  const { width, height } = element.getBoundingClientRect()
  if (width <= 0 || height <= 0) return
  app.renderer.resize(width, height)
  app.stage.scale.set(width / layout.width, height / layout.height)
  app.render()
}

/** 停稳后归一化角度并停止渲染循环，空闲页面不持续占用动画帧 */
function finishSpin() {
  if (!plans || !app) return
  plans.forEach((plan, index) => { rotations[index] = plan.target })
  plans = undefined
  app.stop()
  updateMeshes()
  app.render()
  const resolve = resolveSpin
  resolveSpin = undefined
  rejectSpin = undefined
  resolve?.()
}

/** 每帧只更新现有网格，以真实时钟驱动转速而不依赖帧数累加 */
function updateSpin() {
  if (!plans) return
  const elapsed = performance.now() - startedAt
  if (elapsed >= spinDuration) {
    finishSpin()
    return
  }
  plans.forEach((plan, index) => { rotations[index] = sampleSpinAngle(plan, elapsed) })
  updateMeshes()
}

/** 后台或减少动态效果时直接揭晓，避免后台节流让页面一直等待 */
function handleMotionChange() {
  if (document.hidden || motionPreference?.matches) finishSpin()
}

/** 渲染上下文丢失时终止本轮，交由页面退款并重新挂载画布 */
function handleContextLost(event: Event) {
  event.preventDefault()
  app?.stop()
  plans = undefined
  const reject = rejectSpin
  resolveSpin = undefined
  rejectSpin = undefined
  reject?.(new Error('拨轮渲染上下文已丢失'))
  ready.value = false
  failed.value = true
  emit('error')
}

/** 初始化独立 WebGL 场景，首帧前上传所有奖品，避免转动到背面奖品时才上传纹理 */
async function initialize() {
  const candidate = new Application()
  try {
    await candidate.init({
      width: layout.width,
      height: layout.height,
      preference: 'webgl',
      backgroundAlpha: 0,
      antialias: true,
      resolution: 2,
      autoDensity: true,
      autoStart: false,
      sharedTicker: false,
    })
    if (disposed) {
      candidate.destroy({ removeView: true }, { children: true })
      return
    }
    app = candidate
    const images = await Promise.all([...slotPrizes.map((prize) => prize.image), surfaceUrl]
      .map(loadDecodedImage))
    if (disposed) return

    slotPrizes.forEach((prize, index) => {
      const image = images[index]
      if (!image) throw new Error('奖品素材不完整')
      textures.set(prize.id, new Texture({
        source: new ImageSource({
          resource: image,
          autoGenerateMipmaps: true,
          scaleMode: 'linear',
          mipmapFilter: 'linear',
        }),
      }))
    })

    const scene = new Container({ sortableChildren: true, eventMode: 'none' })
    const mask = new Graphics().roundRect(8, 28, 333, 310, 65).fill(0xffffff)
    scene.mask = mask
    app.stage.eventMode = 'none'
    app.stage.addChild(scene, mask)
    reels.forEach((prizes) => {
      const column = prizes.map((prize) => {
        const mesh = new PerspectiveMesh({
          texture: textures.get(prize.id)!,
          verticesX: 4,
          verticesY: 4,
        })
        scene.addChild(mesh)
        return mesh
      })
      meshes.push(column)
    })
    app.ticker.add(updateSpin)
    app.canvas.setAttribute('aria-hidden', 'true')
    app.canvas.addEventListener('webglcontextlost', handleContextLost)
    host.value?.appendChild(app.canvas)
    await app.renderer.prepare.upload([...textures.values()])
    if (disposed) return
    updateMeshes()
    resizeCanvas()
    observer = new ResizeObserver(resizeCanvas)
    if (host.value) observer.observe(host.value)
    ready.value = true
    emit('ready')
  } catch (error) {
    if (import.meta.env.DEV) console.error('PixiJS 拨轮初始化失败', error)
    if (disposed) return
    if (!app && candidate.renderer) candidate.destroy({ removeView: true }, { children: true })
    ready.value = false
    failed.value = true
    emit('error')
  }
}

/** 将三列停到中奖奖品，支持键盘和减少动态效果时立即落位 */
async function spinTo(prizeId: string, instant = false) {
  if (!ready.value || !app || plans || disposed) throw new Error('拨轮尚未就绪')
  const indices = reels.map((prizes) => prizes.findIndex((prize) => prize.id === prizeId))
  if (indices.some((index) => index < 0)) throw new Error('奖品不在当前奖池中')
  plans = createSpinPlans(rotations, indices)
  if (instant || motionPreference?.matches || document.hidden) {
    finishSpin()
    return
  }

  await new Promise<void>((resolve, reject) => {
    resolveSpin = resolve
    rejectSpin = reject
    startedAt = performance.now()
    app!.start()
  })
}

onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionPreference.addEventListener('change', handleMotionChange)
  document.addEventListener('visibilitychange', handleMotionChange)
  void initialize()
})

onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  motionPreference?.removeEventListener('change', handleMotionChange)
  document.removeEventListener('visibilitychange', handleMotionChange)
  rejectSpin?.(new Error('拨轮页面已退出'))
  resolveSpin = undefined
  rejectSpin = undefined
  plans = undefined
  if (app) {
    app.canvas.removeEventListener('webglcontextlost', handleContextLost)
    meshes.forEach((column) => column.forEach((mesh) => mesh.geometry.destroy()))
    app.destroy({ removeView: true }, { children: true })
    app = undefined
  }
  textures.forEach((texture) => texture.destroy(true))
  textures.clear()
  meshes.length = 0
})

defineExpose({ spinTo })
</script>

<template>
  <div class="pixi-slot-machine" :aria-busy="spinning || !ready">
    <img
      class="pixi-slot-surface"
      :src="surfaceUrl"
      alt=""
      draggable="false"
    />
    <div class="pixi-slot-selection" aria-hidden="true" />
    <div
      ref="host"
      class="pixi-slot-canvas"
      :class="{ 'is-loading': !ready }"
      aria-hidden="true"
    />
    <VanLoading v-if="!ready && !failed" class="pixi-slot-loading" color="#007aff" />
  </div>
</template>

<style scoped lang="scss">
.pixi-slot-machine {
  position: relative;
  width: calc(100% - 26px);
  height: 366px;
  isolation: isolate;

  // 固定渐隐覆盖底图和奖品，使轨道上下自然融入页面背景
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

.pixi-slot-surface {
  position: absolute;
  width: 100%;
  height: 100%;
  inset: 0;
  pointer-events: none;
  user-select: none;
}

.pixi-slot-selection {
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

.pixi-slot-canvas {
  position: absolute;
  z-index: 2;
  inset: 0;
  pointer-events: none;

  &.is-loading {
    visibility: hidden;
  }

  :deep(canvas) {
    display: block;
    width: 100%;
    height: 100%;
  }
}

.pixi-slot-loading {
  position: absolute;
  z-index: 4;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
</style>
