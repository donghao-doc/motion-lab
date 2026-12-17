<script setup lang="ts">
import { computed, shallowRef, ref, useTemplateRef } from 'vue'
import { getImageUrl } from '@/config/assets'
import PageNavBar from '@/components/PageNavBar.vue'
import { useDanmaku } from './composables/useDanmaku'
import type { DanmakuMessage } from './types'

const lakeImageUrl = getImageUrl('danmaku/alpine-lake.jpg')

// 消息按发送顺序保留，新消息优先寻找可以立即入场的轨道
const messages = shallowRef<DanmakuMessage[]>([
  { id: 0, text: '这个湖也太清澈了', own: false },
  { id: 1, text: '想在这里待一整天', own: false },
  { id: 2, text: '像走进了电影里', own: false },
  { id: 3, text: '把这份宁静收藏了', own: true },
])
const stage = useTemplateRef<HTMLElement>('stage')
const measurement = useTemplateRef<HTMLSpanElement>('measurement')
const { lanes, vPosition } = useDanmaku(messages, stage, measurement)
const draft = ref('')
const announcement = ref('')
const canSend = computed(() => draft.value.trim().length > 0)
let nextMessageId = messages.value.length

/** 追加评论到播放队列，保留正在展示的弹幕及其动画进度 */
function handleSend() {
  const text = draft.value.trim()
  if (!text) return

  messages.value = [...messages.value, { id: nextMessageId++, text, own: true }]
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

      <figure ref="stage" class="danmaku-stage">
        <img
          class="danmaku-image"
          :src="lakeImageUrl"
          alt="晴空下的青山环抱湖泊，清澈的湖水映出水底的卵石"
          width="1024"
          height="1536"
          fetchpriority="high"
        />
        <div class="danmaku-tracks" aria-label="当前弹幕">
          <span ref="measurement" class="danmaku-measurement" aria-hidden="true" />
          <div
            v-for="(lane, index) in lanes"
            :key="index"
            class="danmaku-track"
          >
            <span
              v-for="flight in lane.flights"
              :key="flight.id"
              v-position="flight"
              class="danmaku-message"
              :class="{ 'is-own': flight.message.own }"
            >{{ flight.message.text }}</span>
            <div
              class="danmaku-static-track"
              tabindex="0"
              :aria-label="`第 ${index + 1} 行弹幕，可横向滚动查看`"
            >
              <span
                v-for="message in lane.messages"
                :key="message.id"
                class="danmaku-static-message"
                :class="{ 'is-own': message.own }"
              >{{ message.text }}</span>
            </div>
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
}

.danmaku-message,
.danmaku-static-message,
.danmaku-measurement {
  color: #fff;
  font-size: 18px;
  font-weight: 500;
  line-height: 28px;
  text-shadow: 0 2px 4px #183c5b99;
  white-space: nowrap;

  &.is-own {
    color: #52b9ff;
    text-shadow: 0 1px 3px #153855;
  }
}

.danmaku-message {
  position: absolute;
  top: 0;
  left: 0;
}

.danmaku-measurement {
  position: absolute;
  width: max-content;
  visibility: hidden;
}

.danmaku-static-track {
  display: none;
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

@media (prefers-reduced-motion: reduce) {
  .danmaku-message {
    display: none;
  }

  // 减少动态效果时保留全部评论，可手动横向查看本行新增内容
  .danmaku-static-track {
    display: flex;
    overflow-x: auto;
    gap: 24px;
    margin-inline: 24px;
    pointer-events: auto;
  }

  .danmaku-static-message {
    flex: 0 0 auto;
  }
}
</style>
