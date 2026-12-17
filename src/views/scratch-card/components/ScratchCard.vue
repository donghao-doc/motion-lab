<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import type { TextStyleOptions } from 'pixi.js'
import { getImageUrl } from '@/config/assets'
import { createScratchCardScene, type ScratchCardScene } from '../scene'

const letterBackground = `url("${getImageUrl('scratch-card/letter-paper.jpg')}")`

/** 由页面配置的揭晓文案及 PixiJS 文字样式 */
interface ScratchCardProps {
  // 刮开后显示的文字，同时用于辅助技术播报
  text: string
  // 覆盖场景默认样式，支持字体、字号、颜色、描边及换行等配置
  textStyle?: Partial<TextStyleOptions>
}

/** 将画布加载和刮开进度同步给页面操作区 */
interface ScratchCardEmits {
  // 场景可操作时为 true，加载或失败时为 false
  ready: [ready: boolean]
  // 通知是否已完整揭晓，供页面更新提示语
  complete: [completed: boolean]
}

const props = defineProps<ScratchCardProps>()
const emit = defineEmits<ScratchCardEmits>()
const host = useTemplateRef<HTMLDivElement>('host')
const status = ref<'loading' | 'ready' | 'error'>('loading')
const progress = ref(0)
const percentage = computed(() => Math.floor(progress.value * 100))
const completed = computed(() => progress.value === 1)
let controller: AbortController | undefined
let scene: ScratchCardScene | undefined

/** 初始化或重试场景，已取消的异步任务不得覆盖新一轮状态 */
async function initialize() {
  if (!host.value) return
  controller?.abort()
  scene?.destroy()
  scene = undefined
  const currentController = new AbortController()
  controller = currentController
  status.value = 'loading'
  progress.value = 0
  emit('ready', false)
  emit('complete', false)

  try {
    const nextScene = await createScratchCardScene({
      host: host.value,
      signal: currentController.signal,
      text: props.text,
      textStyle: props.textStyle,
      onProgress: (value) => {
        progress.value = value
        emit('complete', value === 1)
      },
    })
    if (currentController.signal.aborted) {
      nextScene?.destroy()
      return
    }
    scene = nextScene
    // 异步加载期间文案也可能改变，使用此刻最新的配置同步一次
    scene?.setText(props.text, props.textStyle)
    status.value = 'ready'
    emit('ready', true)
  } catch {
    if (currentController.signal.aborted) return
    status.value = 'error'
  }
}

/** 重置已加载的场景，不重复请求素材或创建 WebGL 上下文 */
function reset() {
  if (status.value === 'ready') scene?.reset()
}

/** 通过键盘完整揭晓，给无法执行拖动操作的用户提供等价入口 */
function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  if (status.value === 'ready') scene?.reveal()
}

watch(
  () => [props.text, props.textStyle],
  () => scene?.setText(props.text, props.textStyle),
  { deep: true },
)

onMounted(() => void initialize())
onBeforeUnmount(() => {
  controller?.abort()
  scene?.destroy()
})

defineExpose({ reset })
</script>

<template>
  <section class="scratch-letter" aria-label="惊喜信笺">
    <div class="scratch-disc">
      <div
        ref="host"
        class="scratch-canvas"
        role="button"
        :tabindex="status === 'ready' ? 0 : -1"
        :aria-busy="status === 'loading'"
        :aria-disabled="status !== 'ready' || completed"
        :aria-label="completed
          ? `已揭晓：${text}`
          : '刮开惊喜卡片；也可按回车或空格完整揭晓'"
        @keydown="handleKeydown"
      />
      <p v-if="status === 'loading'" class="scratch-overlay" role="status">
        正在准备小惊喜…
      </p>
      <div v-else-if="status === 'error'" class="scratch-overlay" role="alert">
        <p>卡片暂时没准备好</p>
        <VanButton class="scratch-retry" size="small" @click="initialize">
          重新加载
        </VanButton>
      </div>
    </div>

    <div class="scratch-progress-row">
      <span class="scratch-progress-label">
        {{ completed ? '已揭晓' : '已刮开' }}
        <span class="scratch-percentage">{{ percentage }}%</span>
      </span>
      <progress
        class="scratch-progress"
        :value="percentage"
        max="100"
        aria-label="卡片刮开进度"
      />
    </div>
    <span class="scratch-announcement" role="status">
      {{ completed ? `惊喜已揭晓：${text}` : '' }}
    </span>
  </section>
</template>

<style scoped lang="scss">
.scratch-letter {
  position: relative;
  box-sizing: border-box;
  width: 325px;
  padding: 32px 18px 29px;
  border: 1px solid rgb(255 255 255 / 75%);
  border-radius: 20px;
  background: #fcf8f1 v-bind(letterBackground) center / 100% 100%;
  box-shadow: 0 4px 7px rgb(97 61 78 / 10%), 0 1px 2px rgb(97 61 78 / 4%);
}

.scratch-disc {
  position: relative;
  box-sizing: border-box;
  width: 270px;
  height: 270px;
  margin-inline: auto;
  border: 3px solid #fffaff;
  border-radius: 50%;
  background: #d8c6e9;
  box-shadow: 0 4px 5px rgb(86 57 98 / 19%), 0 0 0 1px #cdbbd7;
}

.scratch-canvas {
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 50%;
  cursor: crosshair;
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;

  &:focus-visible {
    outline: 3px solid #82609f;
    outline-offset: 7px;
  }

  &[aria-disabled='true'] {
    cursor: default;
  }

  :deep(canvas) {
    display: block;
    width: 100%;
    height: 100%;
    touch-action: none;
  }
}

.scratch-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  border-radius: 50%;
  background: #e4d7ed;
  color: #62486f;
  font-size: 14px;

  p {
    margin: 0;
  }
}

.scratch-retry {
  --van-button-default-background: #fffafc;
  --van-button-default-color: #62486f;
  --van-button-radius: 10px;
  padding-inline: 16px;
}

.scratch-progress-row {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-top: 22px;
}

.scratch-progress-label {
  flex: 0 0 auto;
  color: #71596f;
  font-size: 14px;
  line-height: 20px;
  white-space: nowrap;
}

.scratch-percentage {
  display: inline-block;
  min-width: 32px;
  margin-left: 3px;
  font-variant-numeric: tabular-nums;
}

.scratch-progress {
  width: 100%;
  min-width: 0;
  height: 7px;
  overflow: hidden;
  border: 0;
  border-radius: 20px;
  appearance: none;
  background: #ede3f0;
  color: #b58dcf;

  &::-webkit-progress-bar {
    border-radius: 20px;
    background: #ede3f0;
  }

  &::-webkit-progress-value {
    border-radius: 20px;
    background: #b58dcf;
  }

  &::-moz-progress-bar {
    border-radius: 20px;
    background: #b58dcf;
  }
}

.scratch-announcement {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
