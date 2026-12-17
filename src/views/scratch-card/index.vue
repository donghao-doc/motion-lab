<script setup lang="ts">
import { ref, shallowRef, useTemplateRef } from 'vue'
import type { TextStyleOptions } from 'pixi.js'
import { getImageUrl } from '@/config/assets'
import PageNavBar from '@/components/PageNavBar.vue'
import ScratchCard from './components/ScratchCard.vue'

const pageBackground = `url("${getImageUrl('scratch-card/page-background.jpg')}")`

// 修改此处即可调整揭晓内容与文字样式，更新时会保留已有刮擦进度
const revealText = ref('慢一点，也很好')
const revealTextStyle = shallowRef<Partial<TextStyleOptions>>({
  fontFamily: ['Songti SC', 'STSong', 'serif'],
  fontSize: 18,
  fill: '#502649',
})

const card = useTemplateRef<InstanceType<typeof ScratchCard>>('card')
const ready = ref(false)
const completed = ref(false)

/** 开启同一张信笺的新一轮刮擦 */
function handleReset() {
  card.value?.reset()
}
</script>

<template>
  <div class="scratch-page">
    <PageNavBar class="scratch-nav" title="刮刮卡" />

    <div class="scratch-content">
      <header class="scratch-heading">
        <p class="scratch-eyebrow">留给自己的一句话</p>
        <h1 class="scratch-title">
          <span>慢一点，</span>
          <span>也会遇见惊喜。</span>
        </h1>
      </header>

      <ScratchCard
        ref="card"
        :text="revealText"
        :text-style="revealTextStyle"
        @ready="ready = $event"
        @complete="completed = $event"
      />

      <p class="scratch-hint">
        {{ completed ? '愿这份温柔，陪你度过今天' : '轻轻划开，读一句温柔的话' }}
      </p>
      <VanButton
        class="scratch-reset"
        block
        :disabled="!ready"
        @click="handleReset"
      >
        再刮一次
      </VanButton>
    </div>
  </div>
</template>

<style scoped lang="scss">
.scratch-page {
  --van-nav-bar-background: transparent;
  --van-nav-bar-title-text-color: #352337;
  box-sizing: border-box;
  min-height: 100svh;
  background: #fcf9f8 v-bind(pageBackground) center / 100% 100%;
  color: #352337;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  -webkit-tap-highlight-color: transparent;
}

.scratch-nav {
  --page-nav-bar-left-padding: 4px;
}

.scratch-content {
  display: flex;
  align-items: center;
  flex-direction: column;
  padding: 44px 25px calc(72px + env(safe-area-inset-bottom));
}

.scratch-heading {
  margin-bottom: 26px;
  text-align: center;
}

.scratch-eyebrow {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 13px;
  margin: 0;
  color: #8c768f;
  font-size: 14px;
  letter-spacing: 3px;
  line-height: 22px;

  &::before,
  &::after {
    width: 18px;
    height: 1px;
    background: #b5a3b6;
    content: '';
  }
}

.scratch-title {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin: 16px 0 0;
  padding-left: 16px;
  font-size: 27px;
  font-weight: 500;
  letter-spacing: 1px;
  line-height: 34px;
}

.scratch-hint {
  margin: 22px 0 0;
  color: #947b9b;
  font-size: 14px;
  line-height: 22px;
  text-align: center;
}

.scratch-reset {
  --van-button-default-background: transparent;
  --van-button-default-color: #5b3265;
  --van-button-default-border-color: #aa8bb4;
  --van-button-default-height: 48px;
  --van-button-radius: 24px;
  --van-button-normal-font-size: 20px;
  margin-top: 37px;
  font-weight: 600;
  transition: background-color 160ms ease, transform 160ms ease;

  &:active:not(:disabled) {
    background-color: #f1e8f4;
    transform: scale(0.98);
  }

  &:focus-visible {
    outline: 2px solid #82609f;
    outline-offset: 4px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .scratch-reset {
    transition: none;
  }
}
</style>
