import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type ObjectDirective,
  type Ref,
} from 'vue'
import type { DanmakuMessage } from '../types'

/** 正在图片上移动的一次弹幕播放 */
interface DanmakuFlight {
  // 本次播放的唯一标识，同一条评论再次播放时生成新标识
  id: number
  // 本次播放对应的评论，保留原消息标识与颜色
  message: DanmakuMessage
  // 所在轨道，从零开始编号
  lane: number
  // 相对图片左边缘的位置，单位为实际渲染像素
  x: number
  // 按当前字体测量的文字宽度，单位为实际渲染像素
  width: number
}

const laneCount = 4
const initialOffsets = [24, 160, 36, 160]

/** 调度四条等速轨道，按文字实际宽度留出间距并优先播放新消息 */
export function useDanmaku(
  messages: Ref<DanmakuMessage[]>,
  stage: Readonly<Ref<HTMLElement | null>>,
  measurement: Readonly<Ref<HTMLElement | null>>,
) {
  const flights = shallowRef<DanmakuFlight[]>([])
  const elements = new Map<number, HTMLSpanElement>()
  const pending: DanmakuMessage[] = []
  const replays: DanmakuMessage[] = []
  const lanes = computed(() => Array.from({ length: laneCount }, (_, index) => ({
    messages: messages.value.filter((_, messageIndex) => messageIndex % laneCount === index),
    flights: flights.value.filter((flight) => flight.lane === index),
  })))
  let width = 0
  let nextFlightId = 0
  let acceptedCount = 0
  let lastLane = -1
  let frameId: number | undefined
  let lastTime: number | undefined
  let observer: ResizeObserver | undefined
  let motionPreference: MediaQueryList | undefined

  /** 将逐帧位置直接写入合成属性，避免每帧触发 Vue 渲染 */
  function updatePosition(flight: DanmakuFlight) {
    const element = elements.get(flight.id)
    if (element) element.style.transform = `translateX(${flight.x}px)`
  }

  // Vue 只管理弹幕节点的增删，节点挂载时立即应用已有的位置
  const vPosition: ObjectDirective<HTMLSpanElement, DanmakuFlight> = {
    mounted(element, { value }) {
      elements.set(value.id, element)
      updatePosition(value)
    },
    unmounted(_element, { value }) {
      elements.delete(value.id)
    },
  }

  /** 使用与弹幕一致的字体测量宽度，兼容中英文、表情和长文本 */
  function measureMessage(message: DanmakuMessage) {
    const element = measurement.value
    if (!element) return 0

    element.textContent = message.text
    return element.getBoundingClientRect().width
  }

  /** 为一条评论创建独立节点，不改变其他弹幕的位置与播放进度 */
  function createFlight(message: DanmakuMessage, lane: number, x: number): DanmakuFlight {
    return {
      id: nextFlightId++,
      message,
      lane,
      x,
      width: measureMessage(message),
    }
  }

  /** 选择右侧已空出安全间距的轨道，优先使用空余空间最多的一行 */
  function findAvailableLane(active: DanmakuFlight[]) {
    const gap = width / 355 * 32
    let bestLane = -1
    let nearestTail = Number.POSITIVE_INFINITY

    for (let offset = 1; offset <= laneCount; offset++) {
      const lane = (lastLane + offset) % laneCount
      const tail = active
        .filter((flight) => flight.lane === lane)
        .reduce((right, flight) => Math.max(right, flight.x + flight.width), 0)

      if (tail + gap <= width && tail < nearestTail) {
        bestLane = lane
        nearestTail = tail
      }
    }

    return bestLane
  }

  /** 新消息优先于循环消息入场，轨道繁忙时仅等待右侧让出间距 */
  function flushQueue(active: DanmakuFlight[]) {
    while (pending.length || replays.length) {
      const lane = findAvailableLane(active)
      if (lane < 0) break

      const message = pending.shift() ?? replays.shift()
      if (!message) break

      active.push(createFlight(message, lane, width))
      lastLane = lane
    }
  }

  /** 等速移动保证后发弹幕不会追上前一条，完全离屏后才回收节点 */
  function tick(time: number) {
    const elapsed = lastTime === undefined ? 0 : Math.min((time - lastTime) / 1000, 0.1)
    const distance = elapsed * width / 355 * 40
    lastTime = time
    const active: DanmakuFlight[] = []

    for (const flight of flights.value) {
      flight.x -= distance
      if (flight.x + flight.width <= 0) {
        replays.push(flight.message)
      } else {
        active.push(flight)
        updatePosition(flight)
      }
    }

    flushQueue(active)
    // 仅节点增删时更新响应式数组，位置更新由当前帧直接完成
    if (
      active.length !== flights.value.length ||
      active.some((flight, index) => flight !== flights.value[index])
    ) {
      flights.value = active
    }
    frameId = requestAnimationFrame(tick)
  }

  /** 页面隐藏或启用减少动态效果时暂停，恢复时从当前位置继续 */
  function syncPlayback() {
    if (frameId !== undefined) cancelAnimationFrame(frameId)
    frameId = undefined
    lastTime = undefined

    if (width > 0 && !document.hidden && !motionPreference?.matches) {
      frameId = requestAnimationFrame(tick)
    }
  }

  /** 尺寸变化时重测文字并校正相邻间距，避免窄屏或旋转后重叠 */
  function resize() {
    const nextWidth = stage.value?.getBoundingClientRect().width ?? 0
    if (nextWidth <= 0 || !measurement.value) return

    const previousWidth = width
    width = nextWidth

    if (previousWidth === 0) {
      const initial = messages.value.slice(0, laneCount)
      flights.value = initial.map((message, lane) =>
        createFlight(message, lane, width / 355 * (initialOffsets[lane] ?? 0)),
      )
      pending.push(...messages.value.slice(initial.length))
      acceptedCount = messages.value.length
    } else {
      const gap = width / 355 * 32
      for (const flight of flights.value) {
        flight.x *= width / previousWidth
        flight.width = measureMessage(flight.message)
      }
      for (let lane = 0; lane < laneCount; lane++) {
        const row = flights.value
          .filter((flight) => flight.lane === lane)
          .sort((first, second) => first.x - second.x)
        let right = Number.NEGATIVE_INFINITY
        for (const flight of row) {
          flight.x = Math.max(flight.x, right + gap)
          right = flight.x + flight.width
          updatePosition(flight)
        }
      }
    }

    syncPlayback()
  }

  watch(messages, (value) => {
    if (width === 0) return

    pending.push(...value.slice(acceptedCount))
    acceptedCount = value.length
    if (frameId === undefined) syncPlayback()
  })

  onMounted(() => {
    motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    motionPreference.addEventListener('change', syncPlayback)
    document.addEventListener('visibilitychange', syncPlayback)
    observer = new ResizeObserver(resize)
    if (stage.value) observer.observe(stage.value)
    resize()
  })

  onBeforeUnmount(() => {
    if (frameId !== undefined) cancelAnimationFrame(frameId)
    observer?.disconnect()
    motionPreference?.removeEventListener('change', syncPlayback)
    document.removeEventListener('visibilitychange', syncPlayback)
    elements.clear()
  })

  return { lanes, vPosition }
}
