<script setup lang="ts">
import PageNavBar from '@/components/PageNavBar.vue'
</script>

<template>
  <div class="slot-lottery-page">
    <PageNavBar title="老虎机抽奖" />
    <div class="slot-lottery-content">
      <h1 class="slot-lottery-title">老虎机抽奖</h1>
    </div>
  </div>
</template>

<style scoped lang="scss">
.slot-lottery-page {
  min-height: 100dvh;
}

.slot-lottery-content {
  padding: 16px;
}

.slot-lottery-title {
  margin: 0;
  font-size: 24px;
}
</style>
