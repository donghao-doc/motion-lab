<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { logoUrl } from '@/config/assets'

const emit = defineEmits<{
  // 可挂载目标页面并测量首页 Logo 的落点
  ready: []
  // 加载层退场完成，恢复页面交互
  finish: []
}>()

const logo = useTemplateRef('logo')
const progress = ref(0)
const failed = ref(false)
const leaving = ref(false)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let target = 0
let frame = 0
let disposed = false
let timer = 0
let moduleFailed = false

/** 首页按实际布局计算位移，直接进入子页面时只淡出加载层 */
async function enterPage() {
  emit('ready')
  await nextTick()
  const mark = logo.value
  if (!mark || reduced.matches || !mark.animate) {
    emit('finish')
    return
  }

  const destination = document.querySelector('[data-home-logo]')?.getBoundingClientRect()
  const from = mark.getBoundingClientRect()
  leaving.value = true
  let end: Keyframe = { opacity: 0 }
  if (destination) {
    const dx = destination.left - from.left
    const dy = destination.top - from.top
    end = { transform: `translate(${dx}px, ${dy}px) scale(${destination.width / from.width})` }
  }
  const travel = mark.animate([end], {
    duration: 420,
    delay: 120,
    easing: 'cubic-bezier(.22,.75,.22,1)',
    fill: 'forwards',
  })
  await travel.finished.catch(() => {})
  if (!disposed) emit('finish')
}

/** 每帧向实际进度靠近，只有两组资源全部完成才能显示 100% */
function updateProgress(percent: number) {
  if (disposed) return
  target = Math.max(target, percent)
  if (frame || progress.value === target) return

  let value = progress.value
  let previous = performance.now()

  /** 按帧间隔计算追赶速度，让不同刷新率下的进度反馈保持一致 */
  function tick(now: number) {
    const dt = Math.max(0, now - previous)
    previous = now
    value += (target - value) * (1 - Math.exp(-dt / 65))
    if (reduced.matches || target - value < 0.5) value = target
    progress.value = Math.floor(value)
    frame = value < target ? requestAnimationFrame(tick) : 0
    if (value === 100) timer = window.setTimeout(enterPage, reduced.matches ? 0 : 150)
  }
  frame = requestAnimationFrame(tick)
}

/** 先绘制轻量加载页，再按需引入 Pixi 和资源清单 */
async function start() {
  // 浏览器会缓存加载失败的模块，只有脚本本身失败才需要重新打开页面
  if (moduleFailed) return window.location.reload()
  failed.value = false
  try {
    moduleFailed = true
    const { preload } = await import('@/utils/preloader')
    moduleFailed = false
    await preload(updateProgress)
  } catch (error) {
    console.error('启动资源加载失败', error)
    failed.value = true
  }
}

onMounted(start)
onBeforeUnmount(() => {
  disposed = true
  cancelAnimationFrame(frame)
  clearTimeout(timer)
})
</script>

<template>
  <section class="loading" :class="{ 'is-leaving': leaving }" aria-label="正在准备资源">
    <div class="loading-content">
      <div class="artwork" aria-hidden="true">
        <div class="orbit" />
        <div class="mark">
          <img ref="logo" :src="logoUrl" alt="" />
        </div>
        <div class="orbit is-front">
          <i class="planet" />
          <i class="planet is-violet" />
        </div>
        <i class="spark" />
        <i class="spark is-small" />
        <i class="dot" />
        <i class="shadow" />
      </div>

      <div class="brand">
        <h1>Motion Lab</h1>
        <p>交互动效实验室</p>
      </div>
      <div
        class="progress"
        role="progressbar"
        aria-label="资源加载进度"
        :aria-valuenow="progress"
      >
        <div class="track">
          <div class="fill" :style="{ '--progress': progress + '%' }" />
        </div>
        <span>{{ progress }}%</span>
      </div>
      <div v-if="failed" class="error" role="alert">
        <p>资源加载失败，请检查网络后重试</p>
        <button type="button" @click="start">重新加载</button>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.loading {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;

  &::before {
    position: absolute;
    inset: 0;
    background: linear-gradient(175deg, #ccdcf6, #cde4f9 45%, #ced9f3);
    content: '';
  }
}

// 以设计稿宽度为基准，横屏和窄高视口下限制整体高度
.loading-content {
  position: relative;
  width: 15em;
  font-size: min(16px, 3.2vh);
  font-size: min(16px, 3.2dvh);
  text-align: center;
}

.artwork {
  position: relative;
  height: 10.5em;
}

.mark {
  position: absolute;
  top: 1.15em;
  left: 50%;
  width: 9.35em;
  translate: -50% 0;

  img {
    display: block;
    width: 100%;
    transform-origin: top left;
  }
}

.orbit {
  position: absolute;
  top: 2.03em;
  left: -0.15em;
  width: 15.6em;
  height: 4.42em;
  rotate: -22deg;

  &::before {
    position: absolute;
    inset: 0;
    border: 0.075em solid #729efb;
    border-bottom-color: transparent;
    border-radius: 50%;
    mask-image: linear-gradient(95deg, #0008, #0001 36%, #0000 55%, #000 95%);
    content: '';
  }

  &.is-front::before {
    border-color: #73caff #23aeff #69d9ff #acaeff;
    clip-path: inset(50% 0 0);
    mask-image: linear-gradient(90deg, #000a, #0008 60%, #000);
  }
}

.planet {
  position: absolute;
  top: 0;
  left: 0;
  width: 1.12em;
  height: 1.12em;
  border-radius: 50%;
  background: radial-gradient(circle at 65% 23%, white 3%, #52b6ff 19%, #005fee 54%, #3abfff 84%);
  box-shadow: inset 0 0 0.16em #fffa;
  offset-path: ellipse(50% 50% at 50% 50%);
  offset-distance: 39%;
  offset-rotate: 0deg;

  &.is-violet {
    width: 0.81em;
    height: 0.81em;
    background: radial-gradient(circle at 60% 28%, #fff, #baafff 30%, #9684f7 63%, #d4d7ff);
    offset-distance: 89%;
  }
}

.spark,
.dot {
  position: absolute;
  top: 0;
  left: 3.35em;
  width: 0.9em;
  height: 0.9em;
  background: #0877ff;
}

.spark {
  clip-path: polygon(
    50% 0, 60% 31%, 69% 40%, 100% 50%, 69% 60%, 60% 69%,
    50% 100%, 40% 69%, 31% 60%, 0 50%, 31% 40%, 40% 31%
  );

  &.is-small {
    top: 6.6em;
    left: 12.55em;
  }
}

.dot {
  top: 1.15em;
  left: 2.3em;
  width: 0.43em;
  height: 0.43em;
  border-radius: 50%;
  background: #ffb576;
}

.shadow {
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 9.5em;
  height: 2.1em;
  translate: -50% 0;
  background: radial-gradient(ellipse closest-side, #398cff7a, #569bfa33 55%, transparent);
}

.brand {
  margin-top: 1.2em;

  h1 {
    margin: 0;
    font-size: 2.12em;
    font-weight: 900;
    letter-spacing: -0.01em;
    line-height: 1.15;
    color: #090a10;
  }

  p {
    margin: 0.57em 0 0;
    font-size: 0.85em;
    line-height: 1.4;
    letter-spacing: 0.22em;
    color: #333e50;
  }
}

.progress {
  width: 13.94em;
  margin: 3.35em auto 0;
  color: #074dff;

  span {
    display: block;
    margin-top: 0.68em;
    font-size: 1.1em;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }
}

.track,
.fill {
  height: 0.46em;
  border-radius: 1em;
  overflow: hidden;
}

.track {
  background: #6998e25c;
}

.fill {
  background: linear-gradient(90deg, #183fff, #0cbfff) left / var(--progress) 100% no-repeat;
  clip-path: inset(0 calc(100% - var(--progress)) 0 0 round 1em);

  &::after {
    display: block;
    opacity: 0;
    height: 100%;
    background: linear-gradient(105deg, transparent 38%, #fff6, transparent 62%);
    content: '';
  }
}

.error {
  position: absolute;
  top: 100%;
  width: 100%;
  font-size: 0.85em;
  color: #354c6d;

  button {
    border: 0;
    border-radius: 2em;
    padding: 0.75em 1.6em;
    color: white;
    background: #1458ed;
    font-weight: 600;
    cursor: pointer;

    &:active {
      opacity: 0.8;
    }
  }
}

@media (prefers-reduced-motion: no-preference) {
  .mark {
    animation: float 3.2s ease-in-out infinite;
  }

  .shadow {
    animation: breathe 3.2s ease-in-out infinite;
  }

  .planet {
    animation: revolve 6s linear infinite;

    &.is-violet {
      animation-delay: -3s;
    }
  }

  .spark {
    animation: glint 2.1s ease-in-out infinite alternate;

    &.is-small {
      animation-delay: -1.6s;
    }
  }

  .fill::after {
    opacity: 1;
    animation: shine 2.2s ease-in-out infinite;
  }
}

.loading {
  &.is-leaving {
    &::before {
      opacity: 0;
      transition: opacity 270ms ease-out 260ms;
    }

    .mark {
      animation-play-state: paused;
    }

    .orbit,
    .shadow,
    .spark,
    .dot,
    .brand,
    .progress {
      opacity: 0;
      transition: opacity 160ms ease-out, scale 220ms ease-in;
    }

    .orbit {
      scale: 0.35;
    }
  }
}

// 不支持椭圆运动路径的浏览器将两颗球固定在轨道两侧
@supports not (offset-path: ellipse(50% 50% at 50% 50%)) {
  .planet {
    top: 76%;
    left: 18%;
    animation: none;

    &.is-violet {
      top: 2%;
      left: 76%;
    }
  }
}

@keyframes float {
  50% { transform: translateY(-0.32em); }
}

@keyframes breathe {
  50% {
    transform: scale(0.83);
    opacity: 0.58;
  }
}

@keyframes revolve {
  from { offset-distance: 39%; }
  to { offset-distance: 139%; }
}

@keyframes glint {
  from {
    transform: scale(0.68);
    opacity: 0.55;
  }
  to {
    transform: scale(1.05);
    opacity: 1;
  }
}

@keyframes shine {
  from { transform: translateX(-100%); }
  75%, to { transform: translateX(100%); }
}
</style>
