import {
  Application,
  Assets,
  Container,
  Graphics,
  Sprite,
  Text,
  type TextStyleOptions,
  type Texture,
} from 'pixi.js'
import { getImageUrl } from '@/config/assets'

const coverUrl = getImageUrl('scratch-card/scratch-cover.jpg')
const revealUrl = getImageUrl('scratch-card/scratch-reveal.jpg')

// 使用固定设计坐标计算轨迹与面积，画布只在显示时按容器宽度缩放
const stageSize = 270
const brushRadius = 20
const sampleStep = 4
const revealThreshold = 0.65

// 揭晓文案的默认样式，页面可覆盖字体、字号、颜色及排版配置
const defaultTextStyle: Partial<TextStyleOptions> = {
  fontFamily: ['Songti SC', 'STSong', 'serif'],
  fontSize: 18,
  fill: '#502649',
  align: 'center',
  wordWrap: true,
  wordWrapWidth: 140,
  breakWords: true,
  lineHeight: 26,
}

/** 页面与刮卡场景之间的初始化约定 */
interface SceneOptions {
  // 承载画布的圆形区域
  host: HTMLDivElement
  // 离页或重新加载时中止异步初始化
  signal: AbortSignal
  // 独立于图片绘制的揭晓文案
  text: string
  // 覆盖默认文案样式，单位采用场景设计像素
  textStyle?: Partial<TextStyleOptions>
  // 以 0～1 通知已刮开的有效面积，完整揭晓时为 1
  onProgress: (progress: number) => void
}

/** Vue 组件可调用的刮卡操作 */
export interface ScratchCardScene {
  // 原位更新文案与样式，保留当前刮擦轨迹及完成状态
  setText: (text: string, textStyle?: Partial<TextStyleOptions>) => void
  // 恢复完整涂层，并清空轨迹与进度
  reset: () => void
  // 为键盘及辅助技术提供完整揭晓操作
  reveal: () => void
  // 解除监听并释放当前场景的 GPU 资源
  destroy: () => void
}

/** 设计坐标系内的一次笔刷位置 */
interface ScratchPoint {
  // 相对画布左边缘的横坐标，单位为设计像素
  x: number
  // 相对画布顶部的纵坐标，单位为设计像素
  y: number
}

/** 创建圆形卡面的 PixiJS 场景，按需渲染并支持取消初始化 */
export async function createScratchCardScene({
  host,
  signal,
  text,
  textStyle,
  onProgress,
}: SceneOptions): Promise<ScratchCardScene | undefined> {
  const [coverTexture, revealTexture] = await Promise.all([
    Assets.load<Texture>(coverUrl),
    Assets.load<Texture>(revealUrl),
  ])
  if (signal.aborted) return

  const app = new Application()
  try {
    await app.init({
      width: stageSize,
      height: stageSize,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      autoStart: false,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      preference: 'webgl',
    })
  } catch (error) {
    if (app.renderer) app.destroy(true, { children: true, context: true })
    throw error
  }

  if (signal.aborted) {
    app.destroy(true, { children: true, context: true })
    return
  }

  const cover = new Sprite(coverTexture)
  const background = new Sprite(revealTexture)
  for (const sprite of [cover, background]) {
    sprite.width = stageSize
    sprite.height = stageSize
  }
  const message = new Text({
    text,
    style: { ...defaultTextStyle, ...textStyle },
    resolution: Math.min(window.devicePixelRatio || 1, 2),
  })
  message.anchor.set(0.5)
  message.position.set(stageSize * 0.68, stageSize / 2)

  // 背景和真实文字共用一个遮罩，确保文案只在刮开的区域中出现
  const content = new Container()
  content.addChild(background, message)
  const scratchMask = new Graphics()
  app.stage.addChild(cover, content, scratchMask)
  content.mask = scratchMask

  const canvas = app.canvas
  canvas.setAttribute('aria-hidden', 'true')
  host.appendChild(canvas)

  // 只统计圆内采样点，已覆盖位置不重复累计，避免沿原轨迹刷出虚假进度
  const samples: ScratchPoint[] = []
  for (let y = sampleStep / 2; y < stageSize; y += sampleStep) {
    for (let x = sampleStep / 2; x < stageSize; x += sampleStep) {
      if (Math.hypot(x - stageSize / 2, y - stageSize / 2) <= stageSize / 2) {
        samples.push({ x, y })
      }
    }
  }
  const scratched = new Uint8Array(samples.length)
  let scratchedCount = 0
  let lastPercentage = 0
  let activePointer: number | null = null
  let lastPoint: ScratchPoint | null = null
  let completed = false
  let destroyed = false
  let frameId = 0

  /** 合并同一帧的笔刷更新，空闲时不运行渲染循环 */
  function requestRender() {
    if (destroyed || frameId) return
    frameId = window.requestAnimationFrame(() => {
      frameId = 0
      if (destroyed || !host.clientWidth) return
      const width = host.clientWidth
      if (app.screen.width !== width) app.renderer.resize(width, width)
      app.stage.scale.set(width / stageSize)
      app.render()
    })
  }

  /** 更新同一个 Text 实例，避免调整文案时重建场景或重置进度 */
  function setText(nextText: string, nextStyle?: Partial<TextStyleOptions>) {
    if (destroyed) return
    message.text = nextText
    message.style = { ...defaultTextStyle, ...nextStyle }
    requestRender()
  }

  /** 释放当前指针，避免松手、切出窗口后继续连接轨迹 */
  function stopScratching() {
    if (activePointer !== null && canvas.hasPointerCapture(activePointer)) {
      canvas.releasePointerCapture(activePointer)
    }
    activePointer = null
    lastPoint = null
  }

  /** 达到有效面积阈值或使用键盘时完整揭晓内容 */
  function reveal() {
    if (destroyed || completed) return
    completed = true
    stopScratching()
    cover.visible = false
    content.mask = null
    scratchMask.visible = false
    onProgress(1)
    requestRender()
  }

  /** 将屏幕坐标映射为设计坐标，保持不同手机上的笔刷比例一致 */
  function getPoint(event: PointerEvent): ScratchPoint {
    const bounds = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * stageSize,
      y: ((event.clientY - bounds.top) / bounds.height) * stageSize,
    }
  }

  /** 追加圆头连续笔画，并计算采样点到整段轨迹的最短距离 */
  function scratch(point: ScratchPoint) {
    const start = lastPoint ?? point
    const dx = point.x - start.x
    const dy = point.y - start.y
    const lengthSquared = dx * dx + dy * dy
    const previousCount = scratchedCount

    for (let index = 0; index < samples.length; index += 1) {
      if (scratched[index]) continue
      const sample = samples[index]
      if (!sample) continue
      const projection = lengthSquared === 0
        ? 0
        : Math.max(0, Math.min(1,
          ((sample.x - start.x) * dx + (sample.y - start.y) * dy) / lengthSquared,
        ))
      const distance = Math.hypot(
        sample.x - start.x - projection * dx,
        sample.y - start.y - projection * dy,
      )
      if (distance <= brushRadius) {
        scratched[index] = 1
        scratchedCount += 1
      }
    }

    const progress = scratchedCount / samples.length
    if (progress >= revealThreshold) {
      reveal()
      return
    }

    // 没有覆盖新面积时不追加几何数据，限制反复刮擦带来的内存增长
    if (scratchedCount !== previousCount) {
      if (lengthSquared > 0) {
        scratchMask.moveTo(start.x, start.y).lineTo(point.x, point.y).stroke({
          color: 0xffffff,
          width: brushRadius * 2,
          cap: 'round',
        })
      }
      scratchMask.circle(point.x, point.y, brushRadius).fill(0xffffff)
    }
    const percentage = Math.floor(progress * 100)
    if (percentage !== lastPercentage) {
      lastPercentage = percentage
      onProgress(progress)
    }
    lastPoint = point
    requestRender()
  }

  /** 只接收圆内的主键和单个指针，圆外按下不开始刮擦 */
  function handlePointerDown(event: PointerEvent) {
    if (completed || activePointer !== null || event.button !== 0) return
    const point = getPoint(event)
    if (Math.hypot(point.x - stageSize / 2, point.y - stageSize / 2) > stageSize / 2) return
    activePointer = event.pointerId
    canvas.setPointerCapture(event.pointerId)
    scratch(point)
  }

  /** 只在当前指针按下期间处理拖动，忽略悬停和其他手指 */
  function handlePointerMove(event: PointerEvent) {
    if (event.pointerId !== activePointer || completed) return
    scratch(getPoint(event))
  }

  /** 松手、系统取消或失去捕获时结束本笔轨迹 */
  function handlePointerEnd(event: PointerEvent) {
    if (event.pointerId === activePointer) stopScratching()
  }

  /** 清空本轮轨迹，复用已加载纹理恢复完整卡面 */
  function reset() {
    if (destroyed) return
    stopScratching()
    completed = false
    scratched.fill(0)
    scratchedCount = 0
    lastPercentage = 0
    cover.visible = true
    scratchMask.clear()
    scratchMask.visible = true
    content.mask = scratchMask
    onProgress(0)
    requestRender()
  }

  const observer = new ResizeObserver(requestRender)
  observer.observe(host)
  canvas.addEventListener('pointerdown', handlePointerDown)
  canvas.addEventListener('pointermove', handlePointerMove)
  canvas.addEventListener('pointerup', handlePointerEnd)
  canvas.addEventListener('pointercancel', handlePointerEnd)
  canvas.addEventListener('lostpointercapture', handlePointerEnd)
  window.addEventListener('blur', stopScratching)
  requestRender()

  /** 卸载场景并释放独占资源，保留 Assets 管理的共享图片缓存 */
  function destroy() {
    if (destroyed) return
    destroyed = true
    window.cancelAnimationFrame(frameId)
    stopScratching()
    observer.disconnect()
    canvas.removeEventListener('pointerdown', handlePointerDown)
    canvas.removeEventListener('pointermove', handlePointerMove)
    canvas.removeEventListener('pointerup', handlePointerEnd)
    canvas.removeEventListener('pointercancel', handlePointerEnd)
    canvas.removeEventListener('lostpointercapture', handlePointerEnd)
    window.removeEventListener('blur', stopScratching)
    app.destroy(true, { children: true, context: true })
  }

  return {
    setText,
    reset,
    reveal,
    destroy,
  }
}
