<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import PageNavBar from '@/components/PageNavBar.vue'
import { getFrame } from '@/utils/preloader/frame'
import posterUrl from '@/assets/frame-animation/idle/000.webp'
import { createFrameAnimationPlayer } from './player'
import DeviceSettings from './DeviceSettings.vue'

const poster = URL.createObjectURL(getFrame(posterUrl))
const host = useTemplateRef<HTMLSpanElement>('host')
const connected = ref(false)
const busy = ref(false)
const failed = ref(false)
const ready = ref(false)
const disabled = computed(() => busy.value || (!ready.value && !failed.value))
let controller: AbortController
let player: Awaited<ReturnType<typeof createFrameAnimationPlayer>>

const status = computed(() => {
  if (failed.value) return '动画加载失败'
  if (busy.value) return connected.value ? '正在断开' : '正在连接'
  return connected.value ? '已连接' : '未连接'
})
const action = computed(() => {
  if (failed.value) return '重新加载'
  if (!ready.value) return '正在加载…'
  if (busy.value) return status.value + '…'
  return connected.value ? '断开连接' : '连接设备'
})

/** 清理失败的加载任务，恢复到可重新初始化的静态首帧 */
function handleError() {
  if (controller.signal.aborted) return
  controller.abort()
  player = undefined
  failed.value = true
  busy.value = false
  connected.value = false
  ready.value = false
}

/** 首帧占位与 Pixi 画布共用尺寸，加载完成后原位切换 */
async function initialize() {
  if (!host.value) return
  failed.value = false
  controller = new AbortController()
  try {
    player = await createFrameAnimationPlayer(host.value, controller.signal)
    ready.value = !!player
  } catch {
    handleError()
  }
}

/** 两个交互入口共用播放锁，动作结束后才改变连接状态 */
async function toggleConnection() {
  if (failed.value) return initialize()
  if (!player || busy.value) return
  busy.value = true
  try {
    await player.transition()
    if (controller.signal.aborted) return
    connected.value = !connected.value
    busy.value = false
  } catch {
    handleError()
  }
}

onMounted(initialize)
onBeforeUnmount(() => {
  controller?.abort()
  URL.revokeObjectURL(poster)
})
</script>

<template>
  <div class="device-page">
    <div class="device-hero">
      <PageNavBar class="device-nav" title="序列帧动画" />
      <div class="device-display">
        <header class="device-heading" :class="{ 'is-expanded': connected || busy }">
          <h1>Buds S1</h1>
          <p
            class="device-status"
            :class="{ 'is-connected': connected, 'is-busy': busy }"
            role="status"
          >
            {{ status }}
          </p>
        </header>

        <button
          type="button"
          class="device-stage"
          :aria-label="`Buds S1，${action}`"
          :disabled="disabled"
          @click="toggleConnection"
        >
          <img v-if="!ready" :src="poster" alt="" />
          <span ref="host" aria-hidden="true" />
        </button>
      </div>
    </div>

    <DeviceSettings :status="status" :connected="connected" />
    <VanButton
      class="device-action"
      type="primary"
      block
      :disabled="disabled"
      @click="toggleConnection"
    >
      {{ action }}
    </VanButton>
  </div>
</template>

<style scoped lang="scss">
.device-page {
  --device-blue: #0849e9;
  --van-nav-bar-background: transparent;
  --van-nav-bar-title-text-color: #070b11;
  --van-nav-bar-icon-color: #14191e;
  --van-primary-color: var(--device-blue);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-height: 100svh;
  padding-bottom: max(12px, env(safe-area-inset-bottom));
  color: #141519;
  background: #fff;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  -webkit-tap-highlight-color: transparent;
}

.device-hero {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  background:
    radial-gradient(ellipse at 50% 48%, rgb(255 255 255 / 19%), transparent 72%),
    linear-gradient(#badbff, #cbe5ff 55%, #e4f3ff 88%, #fff);
}

.device-nav {
  --van-nav-bar-height: clamp(40px, 8svh, 46px);
  --page-nav-bar-left-padding: 1px;
  width: 100%;
}

.device-display {
  position: relative;
  flex: 1;
  width: 100%;
  min-height: 208px;
}

.device-heading {
  position: relative;
  z-index: 1;
  text-align: center;
  pointer-events: none;
  transform: translateY(clamp(12px, 3.2svh, 32px));
  transition: transform 350ms ease-out;

  &.is-expanded {
    transform: none;
  }

  h1 {
    margin: 0;
    font-size: clamp(23px, 4.8svh, 27px);
    line-height: 1.25;
    letter-spacing: 0.1px;
    font-weight: 750;
    color: #03070a;
  }
}

.device-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin: 4px 0 0;
  font-size: clamp(12px, 2.5svh, 14px);
  line-height: 1.4;
  color: #606d79;

  &::before {
    content: '';
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #8a959f;
  }

  &.is-connected::before {
    background: #08b881;
  }

  &.is-busy::before {
    background: var(--device-blue);
  }
}

.device-stage {
  display: block;
  position: absolute;
  inset: 24px 0 8px;
  width: min(100%, 342px);
  margin: 0 auto;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;

  img,
  :deep(canvas) {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}

.device-action {
  --van-button-primary-background: var(--device-blue);
  --van-button-primary-border-color: var(--device-blue);
  --van-button-default-height: clamp(44px, 8svh, 48px);
  --van-button-normal-font-size: 17px;
  --van-button-radius: 12px;
  flex-shrink: 0;
  width: auto;
  margin: clamp(14px, 3svh, 36px) 16px 0;
  font-weight: 600;
}
</style>
