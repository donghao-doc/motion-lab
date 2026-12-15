<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowReactive,
  shallowRef,
  useTemplateRef,
} from 'vue'
import type { Ticker } from 'pixi.js'
import heart from '@/assets/mini-game/ui/heart.png'
import emptyHeart from '@/assets/mini-game/ui/heart-empty.png'
import { GameAudio } from './audio'
import { createScene } from './scene'
import { lives, multiplier, Round, width, type Drop } from './round'
import GameMenu from './GameMenu.vue'

/** 进入暂停前可能处于预备倒计时或比赛中 */
type Phase = 'menu' | 'countdown' | 'playing' | 'paused' | 'result'

/** 容器内的浮动得分提示 */
interface Feedback {
  // 实际得失分或生命损失
  text: string
  // 接取瞬间篮子中心相对画布宽度的百分比
  x: number
  // 以掉落物生成时间区分连续反馈
  id: number
}

const host = useTemplateRef('host')
const phase = ref<Phase>('menu')
const ready = ref(false)
const failed = ref(false)
const countdown = ref(3)
const audio = new GameAudio()
const round = shallowRef(shallowReactive(new Round()))
const seconds = computed(() => round.value.seconds)
const comboBonus = computed(() => multiplier(round.value.combo))
const best = ref(Number(readSetting('best')) || 0)
const sound = ref(readSetting('sound') !== 'off')
const record = ref(false)
const floating = shallowRef<Feedback>()
let scene: Awaited<ReturnType<typeof createScene>>
let controller: AbortController
let remaining = 0
let pointer: number | undefined
let lastX = 0
let direction = 0

/** 存储不可用时仍在当前页面保留最高分和声音设置 */
function readSetting(key: string) {
  try {
    // 兼容更名前保存的最高分和声音设置
    return localStorage.getItem('mini-game:' + key) ?? localStorage.getItem('cosmetic-catch:' + key)
  } catch {
    return null
  }
}

function saveSetting(key: string, value: string) {
  try {
    localStorage.setItem('mini-game:' + key, value)
  } catch {
    // 部分隐私模式禁止写入
  }
}

function toggleSound() {
  sound.value = !sound.value
  saveSetting('sound', sound.value ? 'on' : 'off')
}

/** 初始化失败后允许原地重试，路由离开时丢弃未完成的加载 */
async function init() {
  failed.value = false
  controller = new AbortController()
  try {
    scene = await createScene(host.value!, controller.signal)
    if (!scene) return
    scene.app.ticker.add(tick)
    ready.value = true
  } catch (error) {
    if (controller.signal.aborted) return
    console.error('小游戏加载失败', error)
    failed.value = true
  }
}

/** 重玩时清空上一局动画和输入，预备倒计时不计入比赛时间 */
function start() {
  if (!scene || !ready.value) return
  scene.reset()
  round.value = shallowReactive(new Round())
  remaining = 3000
  countdown.value = 3
  record.value = false
  floating.value = undefined
  phase.value = 'countdown'
  audio.enable(sound.value)
  scene.app.start()
}

/** 只在实际命中时播放反馈，分数归零后仍提示损失生命 */
function onCatch(drop: Drop, delta: number) {
  const game = round.value
  scene!.catchItem(game, drop)
  audio.tone(drop.type === 'bomb' ? 110 : 880 + Math.min(delta, 200) * 2)
  floating.value = {
    text: delta > 0 ? '+' + delta : delta === 0 ? '−1 ♥' : String(delta),
    x: game.basket / width * 100,
    id: drop.start,
  }
}

/** 时间耗尽或第三次碰到炸弹时立即冻结成绩 */
function finish() {
  clearInput()
  phase.value = 'result'
  const score = round.value.score
  if (score > best.value) {
    record.value = true
    best.value = score
    saveSetting('best', String(score))
  }
  audio.tone(record.value ? 1046 : 392, 0.48)
}

/** 使用实际间隔计时，避免低帧率导致一局超过 60 秒 */
function tick(ticker: Ticker) {
  const game = round.value
  let ms = ticker.elapsedMS
  if (phase.value === 'result') {
    scene!.draw(game, ms)
    return
  }
  if (phase.value === 'countdown') {
    remaining -= ms
    if (remaining > 0) {
      countdown.value = Math.ceil(remaining / 1000)
      scene!.draw(game, ms)
      return
    }
    ms = -remaining
    phase.value = 'playing'
    audio.tone(1046)
  }
  if (phase.value !== 'playing') return
  if (direction) game.move(direction * ms * 0.46)
  game.advance(ms, onCatch)
  scene!.draw(game, ms)
  if (game.finished) finish()
  else audio.music(game.elapsed)
}

function clearInput() {
  pointer = undefined
  direction = 0
}

/** 后台切换后要求手动继续，避免用户返回前已被扣分 */
function pause() {
  if (phase.value !== 'playing' && phase.value !== 'countdown') return
  phase.value = 'paused'
  scene!.app.stop()
  audio.enable(false)
  clearInput()
}

function resume() {
  phase.value = remaining > 0 ? 'countdown' : 'playing'
  audio.enable(sound.value)
  scene!.app.start()
}

function menu() {
  scene!.app.stop()
  phase.value = 'menu'
  audio.enable(false)
  clearInput()
}

function down(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || pointer !== undefined) return
  if (phase.value !== 'playing' && phase.value !== 'countdown') return
  pointer = event.pointerId
  lastX = event.clientX
  host.value!.setPointerCapture(pointer)
}

/** 在任意落点开始相对拖动，忽略纵向位移和其他手指 */
function move(event: PointerEvent) {
  if (pointer !== event.pointerId) return
  round.value.move((event.clientX - lastX) * width / host.value!.clientWidth)
  lastX = event.clientX
}

function release(event: PointerEvent) {
  if (pointer === event.pointerId) pointer = undefined
}

function keyboard(event: KeyboardEvent) {
  if (phase.value !== 'playing' && phase.value !== 'countdown') return
  if (event.key === 'Escape' && event.type === 'keydown') pause()
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  direction = event.type === 'keyup' ? 0 : event.key === 'ArrowLeft' ? -1 : 1
}

function visibility() {
  if (document.hidden) pause()
}

onMounted(() => {
  void init()
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', pause)
  window.addEventListener('blur', clearInput)
  window.addEventListener('keydown', keyboard)
  window.addEventListener('keyup', keyboard)
})

onBeforeUnmount(() => {
  controller.abort()
  audio.destroy()
  document.removeEventListener('visibilitychange', visibility)
  window.removeEventListener('pagehide', pause)
  window.removeEventListener('blur', clearInput)
  window.removeEventListener('keydown', keyboard)
  window.removeEventListener('keyup', keyboard)
})
</script>

<template>
  <div class="garden-page">
    <section class="garden" :class="{ 'is-paused': phase === 'paused' }" aria-label="小游戏">
      <div
        ref="host"
        class="playfield"
        :class="{ 'is-hidden': phase === 'menu' }"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="release"
        @pointercancel="release"
        @lostpointercapture="release"
      ></div>
      <template v-if="phase !== 'menu'">
        <header class="hud" :inert="phase === 'paused' || phase === 'result'">
          <span class="score">
            <img src="@/assets/mini-game/ui/star.png" alt="得分" />
            <b :key="round.score">{{ round.score }}</b>
          </span>
          <span class="hearts" :aria-label="`剩余 ${round.hearts} 次机会`">
            <span v-for="n in lives" :key="n" class="heart">
              <img :src="round.hearts >= n ? heart : emptyHeart" alt="" />
              <i v-if="round.hearts < n"></i>
            </span>
          </span>
          <span class="time" :class="{ 'is-urgent': seconds <= 10 }">
            <img src="@/assets/mini-game/ui/clock.png" alt="剩余时间" />
            {{ seconds }}s
          </span>
          <button
            type="button"
            class="pause"
            aria-label="暂停游戏"
            @click="pause"
          >
            <img src="@/assets/mini-game/ui/pause.png" alt="" />
          </button>
        </header>
        <div v-if="phase === 'countdown'" class="countdown">
          <strong :key="countdown">{{ countdown }}</strong>
          <span>左右滑动，接住美妆，躲开炸弹</span>
        </div>
        <div v-if="comboBonus > 1 || seconds <= 10" class="bonus">
          <span v-if="comboBonus > 1">{{ round.combo }} 连击 ×{{ comboBonus }}</span>
          <span v-if="seconds <= 10">冲刺 ×2</span>
        </div>
        <div
          v-if="floating"
          :key="floating.id"
          class="points"
          :class="{ 'is-loss': !floating.text.startsWith('+') }"
          :style="{ left: floating.x + '%' }"
          @animationend="floating = undefined"
        >
          {{ floating.text }}
        </div>
      </template>
      <GameMenu
        v-if="phase === 'menu' || phase === 'paused' || phase === 'result'"
        :phase="phase"
        :game="round"
        :ready="ready"
        :failed="failed"
        :best="best"
        :record="record"
        :sound="sound"
        @start="start"
        @resume="resume"
        @menu="menu"
        @retry="init"
        @sound="toggleSound"
      />
    </section>
  </div>
</template>

<style scoped lang="scss">
.garden-page {
  height: 100vh;
  height: 100dvh;
  display: flex;
  justify-content: center;
  background: #fce3e5;
}

.garden {
  position: relative;
  width: min(100%, 64vh, 30rem);
  width: min(100%, 64dvh, 30rem);
  container-type: inline-size;
  overflow: hidden;
  color: #79351d;
  background: url('@/assets/mini-game/scene/garden.jpg') center / 100% 100%;
  font-family: ui-rounded, 'Arial Rounded MT Bold', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.playfield {
  position: absolute;
  inset: calc(env(safe-area-inset-top) + 14cqw) 0 0;
  padding-bottom: env(safe-area-inset-bottom);
  touch-action: none;
  cursor: grab;

  &:active { cursor: grabbing; }
  &.is-hidden { visibility: hidden; }
}

.playfield :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.hud {
  position: absolute;
  inset: env(safe-area-inset-top) 0 auto;
  display: grid;
  grid-template-columns: 34% 32% 1fr 12%;
  align-items: center;
  height: 14cqw;
  padding-left: 5cqw;
  font-size: 5.3cqw;
  font-weight: 900;
}

.score, .time, .hearts, .pause {
  display: flex;
  align-items: center;
  gap: 1.25cqw;
}

.score img, .time img, .pause img { width: 6cqw; }
.score b { animation: pop 180ms ease-out; }

.heart {
  position: relative;
  display: grid;
  place-items: center;

  img { width: 5.2cqw; }

  i {
    position: absolute;
    width: 14cqw;
    aspect-ratio: 1;
    background: url('@/assets/mini-game/fx/life-loss.png') 0 0 / 400% 200%;
    animation: break-heart 480ms steps(1) forwards;
  }
}

.time {
  font-variant-numeric: tabular-nums;

  &.is-urgent {
    color: #ce3036;
    animation: pop 750ms ease-out infinite;
  }
}

.pause {
  justify-content: center;
  border: 0;
  padding: 0;
  height: 100%;
  background: transparent;
  cursor: pointer;

  &:active { transform: scale(0.9); }
}

.countdown, .bonus, .points {
  position: absolute;
  text-align: center;
  pointer-events: none;
  font-weight: 800;
}

.countdown {
  inset: 35% 0 auto;
  font-size: 4cqw;

  strong {
    display: block;
    font-size: 22cqw;
    color: #ed675b;
    text-shadow: 0 1cqw #fff;
    animation: pop 320ms ease-out;
  }
}

.bonus {
  top: calc(env(safe-area-inset-top) + 15cqw);
  left: 0;
  right: 0;
  color: #bd4938;
  font-size: 3.8cqw;
  text-shadow: 0 1px white;

  span { margin-inline: 1cqw; }
}

.points {
  white-space: nowrap;
  width: max-content;
  bottom: calc(max(8.53cqw, env(safe-area-inset-bottom) + 2.13cqw) + 12cqw);
  font-size: 4.5cqw;
  text-shadow: 0 1px white;
  animation: gain 530ms ease-out forwards;

  &::before, &::after {
    content: '';
    display: inline-block;
    width: 2.6cqw;
    height: 2.6cqw;
    margin: 0 1.4cqw;
    background: url('@/assets/mini-game/particles/glint.png') center / contain no-repeat;
  }

  &.is-loss {
    color: #ce3036;

    &::before, &::after { display: none; }
  }
}

.garden.is-paused :is(.points, .heart i, .time) {
  animation-play-state: paused;
}

@keyframes gain {
  from { transform: translate(-50%, 0); }
  65% { opacity: 1; }
  to { transform: translate(-50%, -8cqw); opacity: 0; }
}

@keyframes pop {
  from { transform: scale(1.18); }
  to { transform: scale(1); }
}

@keyframes break-heart {
  0% { background-position: 0 0; }
  12.5% { background-position: 33.333% 0; }
  25% { background-position: 66.666% 0; }
  37.5% { background-position: 100% 0; }
  50% { background-position: 0 100%; }
  62.5% { background-position: 33.333% 100%; }
  75% { background-position: 66.666% 100%; }
  87.5% { background-position: 100% 100%; }
  100% { opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .heart i, .score b, .time.is-urgent, .countdown strong { animation: none; }
  .heart i { display: none; }
  .points { animation-name: fade; transform: translateX(-50%); }
}

@keyframes fade {
  to { opacity: 0; }
}
</style>
