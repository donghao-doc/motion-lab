<script setup lang="ts">
import { RouterLink } from 'vue-router'
import wheelImage from '@/assets/home/wheel-lottery.webp'
import gridImage from '@/assets/home/grid-lottery.webp'
import slotImage from '@/assets/home/slot-lottery.webp'
import lakeImage from '@/assets/home/danmaku.webp'
import scratchImage from '@/assets/home/scratch-card.webp'
import earbudsImage from '@/assets/home/frame-animation.webp'
import gameImage from '@/assets/home/mini-game.webp'

// 路由名同时用于匹配各入口的配色和插图位置
const demos = [
  { name: 'wheel-lottery', title: '转盘抽奖', image: wheelImage },
  { name: 'grid-lottery', title: '九宫格抽奖', image: gridImage },
  { name: 'slot-lottery', title: '老虎机抽奖', image: slotImage },
  { name: 'danmaku', title: '弹幕效果', image: lakeImage },
  { name: 'scratch-card', title: '刮刮卡', image: scratchImage },
  { name: 'frame-animation', title: '序列帧动画', image: earbudsImage },
  { name: 'mini-game', title: '小游戏', image: gameImage },
]
</script>

<template>
  <div class="home-page">
    <header class="home-brand">
      <img
        data-home-logo
        class="brand-logo"
        src="@/assets/home/logo.webp"
        alt=""
      />
      <div>
        <h1 class="brand-name">Motion Lab</h1>
        <p class="brand-description">交互动效实验室</p>
      </div>
    </header>

    <nav class="demo-grid" aria-label="交互演示">
      <RouterLink
        v-for="(demo, index) in demos"
        :key="demo.name"
        :to="{ name: demo.name }"
        :data-demo="demo.name"
        :style="{ '--order': index }"
        class="demo-card"
      >
        <img class="demo-image" :src="demo.image" alt="" />
        <template v-if="demo.name === 'danmaku'">
          <span class="danmaku-bubble" aria-hidden="true" />
          <span class="danmaku-bubble is-lower" aria-hidden="true" />
        </template>

        <span class="demo-title">{{ demo.title }}</span>
        <span class="demo-arrow" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor">
            <path
              d="M2 10h16m-7-7 7 7-7 7"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped lang="scss">
.home-page {
  box-sizing: border-box;
  min-height: 100svh;
  padding: env(safe-area-inset-top) 7px calc(7px + env(safe-area-inset-bottom));
  background: #f5f6fb;
  color: #0b0b0d;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.home-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 79px;
  padding-inline: 6px;
}

.brand-logo {
  width: 48px;
  height: auto;
}

.brand-name {
  margin: 0;
  font-size: 21px;
  font-weight: 900;
  line-height: 1.15;
}

.brand-description {
  margin: 2px 0 0;
  color: #484c5d;
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: 0.5px;
  line-height: 1.35;
}

.demo-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.demo-card {
  position: relative;
  display: flex;
  box-sizing: border-box;
  height: 175px;
  padding: 0 10px 11px 12px;
  align-items: flex-end;
  justify-content: space-between;
  overflow: hidden;
  border-radius: 18px;
  color: inherit;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
  transition: transform 140ms ease-out;

  &:active {
    transform: scale(0.97);
  }

  &:focus-visible {
    outline: 3px solid #175ef5;
    outline-offset: 2px;
  }

  &[data-demo='wheel-lottery'] {
    grid-column: 1 / -1;
    height: 192px;
    padding: 0 16px 5px;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 12px;
    background: linear-gradient(120deg, #b9dfff, #c5e6ff 40%, #94c2ff);

    .demo-image {
      top: -35px;
      left: 117px;
      width: 276px;
      filter: drop-shadow(0 9px 10px #316bd34d);
    }

    .demo-title {
      font-size: 27px;
      -webkit-text-stroke: 0.6px;
    }

    .demo-arrow {
      width: 33px;
      height: 33px;
      border-radius: 50%;
      background: #2667ff;
      color: #fff;
      transform: none;
    }

    svg {
      width: 16px;
      height: 16px;
    }
  }

  &[data-demo='grid-lottery'] {
    background: linear-gradient(145deg, #d6d0ff, #e6e4ff 72%, #dcd9ff);

    .demo-image {
      top: -7px;
      left: 8px;
      width: 166px;
    }
  }

  &[data-demo='slot-lottery'] {
    background: linear-gradient(145deg, #ffe7cb, #ffeedc);

    .demo-image {
      top: 11px;
      left: 6px;
      width: 170px;
      filter: drop-shadow(0 4px 4px #b8693e45);
    }
  }

  &[data-demo='danmaku'] {
    height: 160px;
    background: #006980;
    color: #fff;

    .demo-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    &::after {
      position: absolute;
      inset: 60% 0 0;
      background: linear-gradient(transparent, #003748a6);
      content: '';
    }
  }

  &[data-demo='scratch-card'] {
    height: 160px;
    background: linear-gradient(130deg, #ece0ff, #e5d3ff);

    .demo-image {
      top: 9px;
      left: 5px;
      width: 170px;
      filter: drop-shadow(2px 7px 5px #744a9740);
    }
  }

  &[data-demo='frame-animation'] {
    background: linear-gradient(160deg, #9ccfff, #bfe7ff);

    .demo-image {
      top: 14px;
      left: 16px;
      width: 151px;
    }

    &::after {
      position: absolute;
      bottom: 31px;
      left: 30%;
      width: 55%;
      height: 18px;
      background: radial-gradient(ellipse, #3078d266, transparent 70%);
      content: '';
    }
  }

  &[data-demo='mini-game'] {
    background: linear-gradient(135deg, #ffd5dc, #ffe2e5 65%, #ffd6db);

    .demo-image {
      top: 1px;
      left: 17px;
      width: 144px;
      filter: drop-shadow(2px 4px 4px #ac5a5338);
    }
  }
}

.demo-image {
  position: absolute;
  inset: 0 auto auto 0;
  pointer-events: none;
}

.demo-title {
  position: relative;
  z-index: 1;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.4px;
  line-height: 1.25;
  -webkit-text-stroke: 0.35px;
}

.demo-arrow {
  z-index: 1;
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  transform: rotate(-45deg);

  svg {
    width: 18px;
    height: 18px;
  }
}

.danmaku-bubble {
  position: absolute;
  top: 30%;
  left: 17%;
  width: 45px;
  height: 22px;
  border-radius: 12px;
  background: linear-gradient(90deg, #fffffff2, #ffffffa6);
  backdrop-filter: blur(4px);

  &.is-lower {
    top: 52%;
    left: 51%;
  }

  &::before {
    position: absolute;
    top: 9px;
    left: 20px;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #899cb6;
    box-shadow: -7px 0 #899cb6, 7px 0 #899cb6;
    content: '';
  }

  &::after {
    position: absolute;
    inset: 1px -40px 1px 76%;
    background: linear-gradient(90deg, #fff9, transparent);
    mask-image: repeating-linear-gradient(transparent, black 3px, transparent 7px);
    filter: blur(1px);
    content: '';
  }
}

// 启动转场期间为飞入的 Logo 留出位置，卡片等转场结束再入场
main[inert] .brand-logo,
main[inert] .demo-grid {
  visibility: hidden;
}

@media (prefers-reduced-motion: no-preference) {
  main[inert] .demo-card,
  main[inert] .demo-image,
  main[inert] .danmaku-bubble {
    animation-play-state: paused;
  }

  .demo-card {
    animation: card-enter 320ms ease-out calc(var(--order) * 35ms) backwards;
  }

  .demo-card[data-demo='wheel-lottery'] .demo-image {
    animation: wheel-enter 780ms cubic-bezier(0.2, 0.8, 0.3, 1);
  }

  .danmaku-bubble {
    animation: bubble-enter 720ms ease-out 200ms backwards;

    &.is-lower {
      animation-delay: 340ms;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .demo-card {
    transition: none;

    &:active {
      transform: none;
      opacity: 0.8;
    }
  }
}

@keyframes card-enter {
  from {
    opacity: 0;
    translate: 0 8px;
  }
}

@keyframes wheel-enter {
  from {
    transform: rotate(-20deg);
  }
}

@keyframes bubble-enter {
  from {
    opacity: 0;
    translate: 36px 0;
  }
}
</style>
