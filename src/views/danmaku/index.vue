<script setup lang="ts">
import { computed, shallowRef, ref } from 'vue'
import lakeImageUrl from '@/assets/danmaku/alpine-lake.jpg'
import PageNavBar from '@/components/PageNavBar.vue'

/** 图片上独立滚动的一条弹幕 */
interface DanmakuMessage {
  // 每次发送时递增，让对应轨道从图片右侧重新开始
  id: number
  // 用户输入或预设的图片评论，以纯文本展示
  text: string
  // 区分用户发送的弹幕，使用蓝色强调
  own: boolean
}

// 每条轨道仅展示一条消息，避免长弹幕在同一行相互追尾
const messages = shallowRef<DanmakuMessage[]>([
  { id: 0, text: '这个湖也太清澈了', own: false },
  { id: 1, text: '想在这里待一整天', own: false },
  { id: 2, text: '像走进了电影里', own: false },
  { id: 3, text: '把这份宁静收藏了', own: true },
])
const draft = ref('')
const announcement = ref('')
const canSend = computed(() => draft.value.trim().length > 0)
let nextMessageId = messages.value.length
let nextLane = 0

/** 将评论轮流送入四条轨道，替换对应轨道并清空输入 */
function handleSend() {
  const text = draft.value.trim()
  if (!text) return

  messages.value = messages.value.map((message, index) =>
    index === nextLane
      ? { id: nextMessageId++, text, own: true }
      : message,
  )
  nextLane = (nextLane + 1) % messages.value.length
  draft.value = ''
  announcement.value = `已发送：${text}`
}

/** 区分输入法确认与回车发送，阻止浏览器重复提交 */
function handleEnter(event: KeyboardEvent) {
  event.preventDefault()
  if (event.isComposing || event.keyCode === 229) return

  handleSend()
}
</script>

<template>
  <div class="danmaku-page">
    <PageNavBar class="danmaku-nav" title="弹幕效果" />

    <section class="danmaku-content" aria-label="图片弹幕">
      <p class="danmaku-description">看风景，也看大家的心情</p>

      <figure class="danmaku-stage">
        <img
          class="danmaku-image"
          :src="lakeImageUrl"
          alt="晴空下的青山环抱湖泊，清澈的湖水映出水底的卵石"
          width="1024"
          height="1536"
          fetchpriority="high"
        />
        <div class="danmaku-tracks" aria-label="当前弹幕">
          <div
            v-for="(message, index) in messages"
            :key="index"
            class="danmaku-track"
          >
            <span
              :key="message.id"
              class="danmaku-message"
              :class="{
                'is-own': message.own,
                'is-new': message.id >= 4,
              }"
            >{{ message.text }}</span>
          </div>
        </div>
      </figure>
    </section>

    <footer class="danmaku-composer">
      <form class="danmaku-form" @submit.prevent="handleSend">
        <label class="danmaku-input-label" for="danmaku-input">弹幕内容</label>
        <VanField
          id="danmaku-input"
          v-model="draft"
          class="danmaku-input"
          aria-describedby="danmaku-hint"
          placeholder="聊聊这张图…"
          autocomplete="off"
          enterkeyhint="send"
          :maxlength="40"
          :border="false"
          @keydown.enter="handleEnter"
        />
        <VanButton
          class="danmaku-send"
          type="primary"
          native-type="submit"
          :disabled="!canSend"
        >
          发送
        </VanButton>
      </form>
      <p id="danmaku-hint" class="danmaku-hint">发一条弹幕，分享你的感受</p>
      <p class="danmaku-announcement" role="status" aria-live="polite">
        {{ announcement }}
      </p>
    </footer>
  </div>
</template>

<style scoped lang="scss">
.danmaku-page {
  --van-primary-color: #007aff;
  --van-nav-bar-background: #fff;
  --van-nav-bar-title-text-color: #1d1d1f;
  display: flex;
  min-height: 100svh;
  flex-direction: column;
  background: #fff;
  color: #1d1d1f;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  -webkit-tap-highlight-color: transparent;
}

.danmaku-nav {
  --van-nav-bar-height: 64px;
  --page-nav-bar-left-padding: 4px;
  border-bottom: 1px solid #e8e8ed;

  :deep(.page-nav-back-button) {
    min-width: 2.75rem;
    min-height: 2.75rem;
  }
}

.danmaku-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 0 10px 46px;
}

.danmaku-description {
  margin: 10px 0 18px;
  color: #777780;
  font-size: 14px;
  line-height: 24px;
  text-align: center;
}

.danmaku-stage {
  position: relative;
  container-type: inline-size;
  overflow: hidden;
  aspect-ratio: 355 / 537;
  margin: 0;
  border-radius: 20px;
  background: #dcecf4;
  isolation: isolate;
}

.danmaku-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.danmaku-tracks {
  position: absolute;
  z-index: 1;
  inset: 0;
  padding-top: 60px;
  pointer-events: none;
}

.danmaku-track {
  position: relative;
  height: 55px;

  &:nth-child(1) {
    --initial-delay: -8.9s;
  }

  &:nth-child(2) {
    --initial-delay: -5s;
  }

  &:nth-child(3) {
    --initial-delay: -9.2s;
  }

  &:nth-child(4) {
    --initial-delay: -5s;
  }
}

.danmaku-message {
  position: absolute;
  top: 0;
  left: 0;
  max-width: none;
  color: #fff;
  font-size: 18px;
  font-weight: 500;
  line-height: 28px;
  text-shadow: 0 2px 4px #183c5b99;
  white-space: nowrap;
  animation: danmaku-drift 14s linear infinite;
  animation-delay: var(--initial-delay);

  &.is-own {
    color: #52b9ff;
    text-shadow: 0 1px 3px #153855;
  }

  &.is-new {
    animation-delay: 0s;
  }
}

.danmaku-composer {
  position: sticky;
  z-index: 2;
  bottom: 0;
  padding: 12px 16px calc(32px + env(safe-area-inset-bottom));
  border-top: 1px solid #e8e8ed;
  background: #fff;
}

.danmaku-form {
  display: flex;
  align-items: center;
  gap: 8px;
}

.danmaku-input {
  --van-field-input-text-color: #1d1d1f;
  --van-field-placeholder-text-color: #777780;
  box-sizing: border-box;
  min-width: 0;
  // 窄屏仍保留 44px 触控高度，输入字体不小于 16px，避免 iOS 聚焦缩放
  min-height: 2.75rem;
  align-items: center;
  padding: 10px 18px;
  border-radius: 24px;
  background: #f2f2f7;
  font-size: max(1rem, 16px);
  line-height: 24px;

  &:focus-within {
    outline: 2px solid #007aff;
    outline-offset: 2px;
  }
}

.danmaku-send {
  --van-button-primary-background: #007aff;
  --van-button-primary-border-color: #007aff;
  --van-button-radius: 24px;
  --van-button-default-height: 44px;
  --van-button-normal-font-size: 16px;
  --van-button-disabled-opacity: 0.5;
  width: 70px;
  min-height: 2.75rem;
  flex: 0 0 auto;
  padding: 0;

  &:active:not(:disabled) {
    background: #0067d9;
  }

  &:focus-visible {
    outline: 2px solid #0059c7;
    outline-offset: 3px;
  }
}

.danmaku-hint {
  margin: 8px 4px 0;
  color: #777780;
  font-size: 12px;
  line-height: 20px;
}

.danmaku-input-label,
.danmaku-announcement {
  position: absolute;
  overflow: hidden;
  width: 1px;
  height: 1px;
  clip-path: inset(50%);
  white-space: nowrap;
}

@keyframes danmaku-drift {
  from {
    transform: translateX(100cqw);
  }

  to {
    transform: translateX(-100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .danmaku-message {
    position: relative;
    display: block;
    overflow: hidden;
    margin-inline: 24px;
    text-overflow: ellipsis;
    animation: none;
  }
}
</style>
