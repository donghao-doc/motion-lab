<script setup lang="ts">
import { ref } from 'vue'

/** 设备详情与动画区域共享同一连接状态 */
defineProps<{
  // 设备信息面板中显示的状态文字
  status: string
  // 连接完成后才显示模拟电量
  connected: boolean
}>()

const detection = ref(false)
const showGestures = ref(false)
const showInfo = ref(false)
const gestures = ref([
  { label: '双击左耳', action: '上一首' },
  { label: '双击右耳', action: '下一首' },
])
const options = ['播放 / 暂停', '上一首', '下一首', '无操作']
</script>

<template>
  <section class="device-settings" aria-label="设备设置">
    <h2>设备设置</h2>
    <div class="setting-row">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3.5 10a8.5 8.5 0 1 1 15 5.4c-1.2 1.4-2 1.9-2.6 3.6a4.5 4.5 0 0 1-8.8-1" />
        <path d="M7.3 10a4.7 4.7 0 1 1 9.4 0c0 1.9-1 3.2-2.4 4.4M7.3 10c3.6 0 4.7 4.7 1.3 5.6" />
      </svg>
      佩戴检测
      <VanSwitch
        v-model="detection"
        class="setting-switch"
        aria-label="佩戴检测"
        @keydown.enter.prevent="detection = !detection"
        @keydown.space.prevent="detection = !detection"
      />
    </div>
    <button type="button" class="setting-row" @click="showGestures = true">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 8a6 6 0 0 1 12 0M8.5 14V7.7a1.5 1.5 0 0 1 3 0v4.2" />
        <path
          d="M11.5 11.9v-1a1.5 1.5 0 0 1 3 0v2m0-1.4a1.5 1.5 0 0 1 3 .3v1.9
            m0-.9a1.5 1.5 0 0 1 3 .2v3.5c0 3.5-2 5.5-5.5 5.5h-2
            c-2.8 0-4.4-1.3-5.9-3.3l-2-3a1.6 1.6 0 0 1 2.4-2.1l1 .9V14"
        />
      </svg>
      手势控制
      <VanIcon name="arrow" />
    </button>
    <button type="button" class="setting-row" @click="showInfo = true">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 11v6M12 7v.3" />
      </svg>
      设备信息
      <VanIcon name="arrow" />
    </button>

    <VanActionSheet v-model:show="showGestures" title="手势控制">
      <div class="setting-panel">
        <label v-for="gesture in gestures" :key="gesture.label" class="setting-row">
          {{ gesture.label }}
          <select v-model="gesture.action">
            <option v-for="option in options" :key="option">{{ option }}</option>
          </select>
        </label>
      </div>
    </VanActionSheet>
    <VanActionSheet v-model:show="showInfo" title="设备信息">
      <div class="setting-panel">
        <div class="setting-row">设备名称<span>Buds S1</span></div>
        <div class="setting-row">连接状态<span>{{ status }}</span></div>
        <div v-if="connected" class="setting-row">剩余电量<span>90%</span></div>
        <p>此页面用于演示耳机交互，不会连接真实蓝牙设备。</p>
      </div>
    </VanActionSheet>
  </section>
</template>

<style scoped lang="scss">
.device-settings {
  margin: 0 16px;
  padding-top: clamp(8px, 2svh, 20px);

  h2 {
    margin: 0 0 8px;
    font-size: 16px;
    line-height: 24px;
    font-weight: 600;
  }
}

.setting-row {
  display: flex;
  align-items: center;
  box-sizing: border-box;
  gap: 12px;
  width: 100%;
  height: clamp(40px, 7.8svh, 62px);
  padding: 0 2px;
  background: transparent;
  border: none;
  border-bottom: 1px solid #dfe2e6;
  color: inherit;
  font-size: 16px;

  svg {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .van-icon {
    color: #97999d;
    font-size: 20px;
    margin-left: auto;
  }

  span,
  select {
    margin-left: auto;
    border: none;
    color: #5a626c;
    background: transparent;
    font-size: 15px;
  }
}

button.setting-row {
  cursor: pointer;

  &:active {
    background: #f5f8fc;
  }
}

.setting-switch {
  --van-switch-size: 22px;
  --van-switch-background: #d4d5d9;
  margin-left: auto;
}

.setting-panel {
  padding: 0 20px 24px;

  p {
    margin: 18px 0 0;
    font-size: 13px;
    line-height: 1.6;
    color: #66707a;
  }
}
</style>
