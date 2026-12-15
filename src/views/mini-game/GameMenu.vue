<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { icons } from './art'
import { items, lives, type Round } from './round'

defineProps<{
  // 当前显示的非比赛界面
  phase: 'menu' | 'paused' | 'result'
  // 本局成绩及生命值
  game: Round
  // 纹理和画布是否就绪
  ready: boolean
  // 加载失败时提供重试入口
  failed: boolean
  // 当前设备历史最高分
  best: number
  // 本局是否刷新纪录
  record: boolean
  // 音乐与反馈音共用开关
  sound: boolean
}>()

defineEmits(['start', 'resume', 'menu', 'retry', 'sound'])
const rules = useTemplateRef('rules')
</script>

<template>
  <div v-if="phase === 'menu'" class="welcome">
    <div class="toolbar">
      <RouterLink to="/" class="back">‹ 首页</RouterLink>
      <button class="sound" :aria-pressed="sound" @click="$emit('sound')">
        {{ sound ? '♫ 声音开' : '♪ 声音关' }}
      </button>
    </div>
    <div class="cover">
      <h1>小游戏</h1>
      <p>左右滑动接美妆，躲开炸弹</p>
      <div class="illustration" aria-hidden="true">
        <img class="basket-back" src="@/assets/mini-game/basket/back.png" alt="" />
        <img class="cleanser" :src="icons.cleanser" alt="" />
        <img class="lotion" :src="icons.lotion" alt="" />
        <img class="serum" :src="icons.serum" alt="" />
        <img class="lipstick" :src="icons.lipstick" alt="" />
        <img class="cream" :src="icons.cream" alt="" />
        <img class="basket-front" src="@/assets/mini-game/basket/front.png" alt="" />
        <img class="glint" src="@/assets/mini-game/particles/glint.png" alt="" />
        <img class="petal" src="@/assets/mini-game/particles/petal.png" alt="" />
      </div>
      <div class="best">
        <img src="@/assets/mini-game/ui/star.png" alt="" />
        最高分 {{ best }}
      </div>
      <button v-if="failed" class="action" @click="$emit('retry')">加载失败，重试</button>
      <button v-else class="action" :disabled="!ready" @click="$emit('start')">
        {{ ready ? '开始游戏' : '准备中…' }}
      </button>
      <button class="link" @click="rules?.showModal()">游戏规则</button>
    </div>
  </div>
  <div v-else class="overlay">
    <div
      class="panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="panel-title"
    >
      <template v-if="phase === 'paused'">
        <h2 id="panel-title">游戏暂停</h2>
        <p>{{ game.score }} 分 · 剩余 {{ game.seconds }} 秒</p>
        <button class="link" :aria-pressed="sound" @click="$emit('sound')">
          {{ sound ? '关闭声音' : '开启声音' }}
        </button>
        <button class="action" autofocus @click="$emit('resume')">继续游戏</button>
        <button class="link" @click="$emit('menu')">放弃本局</button>
      </template>
      <template v-else>
        <h2 id="panel-title">{{ game.hearts ? '时间到' : '爱心已用完' }}</h2>
        <strong class="total">{{ game.score }} 分</strong>
        <p>
          用时 {{ Math.floor(game.elapsed / 1000) }} 秒 ·
          {{ record ? '刷新最高纪录！' : '历史最高 ' + best + ' 分' }}
        </p>
        <div class="stats">
          <span>接住 {{ game.caught }} 件</span>
          <span>最高 {{ game.bestCombo }} 连击</span>
          <span>炸弹 {{ lives - game.hearts }} 次</span>
        </div>
        <button class="action" autofocus @click="$emit('start')">再玩一次</button>
        <button class="link" @click="$emit('menu')">返回开始页</button>
      </template>
    </div>
  </div>
  <dialog ref="rules" class="rules">
    <h2>游戏规则</h2>
    <p>60 秒内左右滑动，移动花篮接住美妆。</p>
    <div class="catalog">
      <span v-for="(item, key) in items" :key="key">
        <img :src="icons[key]" :alt="item.name" />
        {{ item.points > 0 ? '+' : '' }}{{ item.points }}
      </span>
    </div>
    <p>接到炸弹扣 50 分并失去一颗心，随后保护 1 秒。最低 0 分，累计 3 次立即结束。</p>
    <p>每连续接住 5 件提高一次倍率，20 连击达 2 倍。漏接产品或接到炸弹会中断连击。最后 10 秒得分再翻倍！</p>
    <button class="action" @click="rules?.close()">知道了</button>
  </dialog>
</template>

<style scoped lang="scss">
button, .back {
  border: 0;
  padding: 0;
  background: none;
  color: inherit;
  text-decoration: none;
  cursor: pointer;
  font-weight: 700;

  &:active { transform: scale(0.96); }
  &:disabled { opacity: 0.6; }
}

.welcome, .overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  text-align: center;
}

.toolbar {
  position: absolute;
  top: env(safe-area-inset-top);
  inset-inline: 5cqw;
  display: flex;
  justify-content: space-between;
  font-size: 3.8cqw;
}

.back, .sound, .link {
  display: grid;
  place-items: center;
  min-height: 12cqw;
}

.cover, .panel {
  display: flex;
  flex-direction: column;
  align-items: center;
}

h1 {
  margin: 0;
  color: #e85b57;
  font-size: 11cqw;
  letter-spacing: 0.04em;
  line-height: 1.3;
  font-weight: 1000;
  -webkit-text-stroke: 1.6cqw #fff9ea;
  paint-order: stroke fill;
  text-shadow: 0 1.1cqw #e7a187;
  transform: rotate(-3deg);
}

p {
  margin: 0;
  font-size: 3.8cqw;
  line-height: 1.55;
}

.cover p {
  margin-top: 3cqw;
  letter-spacing: 0.06em;
}

.illustration {
  position: relative;
  width: 68cqw;
  height: 52cqw;
  margin-block: 6cqw 4cqw;

  img { position: absolute; }
}

.basket-back, .basket-front {
  width: 72%;
  left: 14%;
  bottom: 0;
}

.basket-front {
  filter: drop-shadow(0 2cqw 1.6cqw #aa452325);
}

.cleanser {
  width: 16%;
  left: 22%;
  top: 24%;
  transform: rotate(-22deg);
}

.lotion {
  width: 17%;
  left: 40%;
  top: 10%;
  transform: rotate(-6deg);
}

.serum {
  width: 14%;
  left: 59%;
  top: 26%;
  transform: rotate(18deg);
}

.lipstick {
  width: 8%;
  left: 4%;
  top: 13%;
  rotate: -25deg;
  animation: float 3s ease-in-out infinite;
}

.cream {
  width: 15%;
  right: 3%;
  top: 7%;
  rotate: 17deg;
  animation: float 3.5s ease-in-out infinite reverse;
}

.glint { width: 6%; left: 26%; top: 4%; }
.petal { width: 8%; right: 1%; top: 57%; }

.best, .catalog span {
  display: flex;
  align-items: center;
  gap: 1.2cqw;
  font-size: 4cqw;
  font-weight: 700;
}

.best img { width: 5cqw; }

.action {
  width: 51cqw;
  height: 12.5cqw;
  margin-top: 4cqw;
  background: url('@/assets/mini-game/ui/button-primary.png') center / 100% 100% no-repeat;
  color: #69251a;
  font-size: 4.7cqw;
  letter-spacing: 0.08em;
  padding-bottom: 0.8cqw;
}

.link { font-size: 3.7cqw; }

.overlay {
  background: #632b264d;
}

.panel, .rules {
  box-sizing: border-box;
  width: 84cqw;
  padding: 13cqw 5cqw 6cqw;
  background: url('@/assets/mini-game/ui/dialog.png') center / 100% 100% no-repeat;
  color: #79351d;
  animation: appear 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

h2 {
  text-align: center;
  margin: 0 0 2cqw;
  font-size: 6cqw;
}

.total {
  color: #d94a41;
  font-size: 8.4cqw;
}

.stats {
  display: flex;
  gap: 3cqw;
  margin-top: 3cqw;
  font-size: 3.3cqw;
}

.rules {
  border: 0;
  text-align: center;
  padding: 15cqw 7cqw 11cqw;

  &::backdrop { background: #632b264d; }

  p {
    margin-top: 2cqw;
    text-align: left;
    font-size: 3.5cqw;
  }
}

.catalog {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  row-gap: 3cqw;
  margin-block: 4cqw;

  span {
    flex-direction: column;
    font-size: 3.4cqw;
  }

  img { height: 8cqw; }
}

@keyframes float {
  50% { transform: translateY(-1.8cqw); }
}

@keyframes appear {
  from { opacity: 0; transform: translateY(3cqw) scale(0.96); }
}

@media (prefers-reduced-motion: reduce) {
  .lipstick, .cream, .panel, .rules { animation: none; }
}
</style>
