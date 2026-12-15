<template>
  <div class="home-page">
    <h1>首页</h1>
    <VanButton type="primary" :to="{ name: 'wheel-lottery' }">
      转盘抽奖
    </VanButton>
    <VanButton type="primary" :to="{ name: 'grid-lottery' }">
      九宫格抽奖
    </VanButton>
    <VanButton type="primary" :to="{ name: 'slot-lottery' }">
      老虎机抽奖
    </VanButton>
    <VanButton type="primary" :to="{ name: 'danmaku' }">
      弹幕效果
    </VanButton>
    <VanButton type="primary" :to="{ name: 'scratch-card' }">
      刮刮卡
    </VanButton>
    <VanButton type="primary" :to="{ name: 'frame-animation' }">
      序列帧动画
    </VanButton>
    <VanButton type="primary" :to="{ name: 'mini-game' }">
      小游戏
    </VanButton>
  </div>
</template>

<style scoped lang="scss">
.home-page {
  padding-inline: 16px;
}
</style>
