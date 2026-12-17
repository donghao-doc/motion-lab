import lipstick from '@/assets/mini-game/items/lipstick.png'
import cleanser from '@/assets/mini-game/items/cleanser.png'
import lotion from '@/assets/mini-game/items/lotion.png'
import cream from '@/assets/mini-game/items/cream.png'
import serum from '@/assets/mini-game/items/serum.png'
import gift from '@/assets/mini-game/items/gift.png'
import bomb from '@/assets/mini-game/items/bomb.png'
import back from '@/assets/mini-game/basket/back.png'
import front from '@/assets/mini-game/basket/front.png'
import collect from '@/assets/mini-game/fx/collect.png'
import poof from '@/assets/mini-game/fx/poof.png'
import lifeLoss from '@/assets/mini-game/fx/life-loss.png'
import glint from '@/assets/mini-game/particles/glint.png'
import petal from '@/assets/mini-game/particles/petal.png'
import garden from '@/assets/mini-game/scene/garden.jpg'
import button from '@/assets/mini-game/ui/button-primary.png'
import dialog from '@/assets/mini-game/ui/dialog.png'
import heart from '@/assets/mini-game/ui/heart.png'
import emptyHeart from '@/assets/mini-game/ui/heart-empty.png'
import star from '@/assets/mini-game/ui/star.png'
import clock from '@/assets/mini-game/ui/clock.png'
import pause from '@/assets/mini-game/ui/pause.png'
import type { Item } from './round'

// 规则页、封面和 Pixi 场景使用同一组产品
const icons: Record<Item, string> = {
  lipstick,
  cleanser,
  lotion,
  cream,
  serum,
  gift,
  bomb,
}

// 场景纹理还会在封面和规则弹窗中作为普通图片展示
export const textureUrls = {
  ...icons,
  back,
  front,
  collect,
  poof,
}

// 纯界面图片无需创建 Pixi 纹理
export const gameArt = {
  ...textureUrls,
  lifeLoss,
  glint,
  petal,
  garden,
  button,
  dialog,
  heart,
  emptyHeart,
  star,
  clock,
  pause,
}
