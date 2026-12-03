import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import HomeView from '@/views/home/index.vue'

// 应用路由表，根路径作为首页入口
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
  },
  {
    path: '/wheel-lottery',
    name: 'wheel-lottery',
    component: () => import('@/views/wheel-lottery/index.vue'),
  },
  {
    path: '/grid-lottery',
    name: 'grid-lottery',
    component: () => import('@/views/grid-lottery/index.vue'),
  },
  {
    path: '/slot-lottery',
    name: 'slot-lottery',
    component: () => import('@/views/slot-lottery/index.vue'),
  },
  {
    path: '/slot-lottery-pixi',
    name: 'slot-lottery-pixi',
    component: () => import('@/views/slot-lottery-pixi/index.vue'),
  },
]

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})
