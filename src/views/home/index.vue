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
    <VanButton type="primary" :to="{ name: 'slot-lottery-pixi' }">
      老虎机抽奖（PixiJS版）
    </VanButton>
  </div>
</template>

<style scoped lang="scss">
.home-page {
  padding-inline: 16px;
}
</style>
