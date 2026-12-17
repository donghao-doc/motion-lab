import { getImageUrl } from '@/config/assets'
import type { Item } from './round'

// 规则页、封面和 Pixi 场景使用同一组产品
const icons: Record<Item, string> = {
  lipstick: getImageUrl('mini-game/items/lipstick.png'),
  cleanser: getImageUrl('mini-game/items/cleanser.png'),
  lotion: getImageUrl('mini-game/items/lotion.png'),
  cream: getImageUrl('mini-game/items/cream.png'),
  serum: getImageUrl('mini-game/items/serum.png'),
  gift: getImageUrl('mini-game/items/gift.png'),
  bomb: getImageUrl('mini-game/items/bomb.png'),
}

// 场景纹理还会在封面和规则弹窗中作为普通图片展示
export const textureUrls = {
  ...icons,
  back: getImageUrl('mini-game/basket/back.png'),
  front: getImageUrl('mini-game/basket/front.png'),
  collect: getImageUrl('mini-game/fx/collect.png'),
  poof: getImageUrl('mini-game/fx/poof.png'),
}

// 纯界面图片无需创建 Pixi 纹理
export const gameArt = {
  ...textureUrls,
  lifeLoss: getImageUrl('mini-game/fx/life-loss.png'),
  glint: getImageUrl('mini-game/particles/glint.png'),
  petal: getImageUrl('mini-game/particles/petal.png'),
  garden: getImageUrl('mini-game/scene/garden.jpg'),
  button: getImageUrl('mini-game/ui/button-primary.png'),
  dialog: getImageUrl('mini-game/ui/dialog.png'),
  heart: getImageUrl('mini-game/ui/heart.png'),
  emptyHeart: getImageUrl('mini-game/ui/heart-empty.png'),
  star: getImageUrl('mini-game/ui/star.png'),
  clock: getImageUrl('mini-game/ui/clock.png'),
  pause: getImageUrl('mini-game/ui/pause.png'),
}
