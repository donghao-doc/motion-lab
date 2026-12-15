import lipstick from '@/assets/mini-game/items/lipstick.png'
import cleanser from '@/assets/mini-game/items/cleanser.png'
import lotion from '@/assets/mini-game/items/lotion.png'
import cream from '@/assets/mini-game/items/cream.png'
import serum from '@/assets/mini-game/items/serum.png'
import gift from '@/assets/mini-game/items/gift.png'
import bomb from '@/assets/mini-game/items/bomb.png'
import type { Item } from './round'

// 规则页、封面和 Pixi 场景使用同一组产品
export const icons: Record<Item, string> = {
  lipstick,
  cleanser,
  lotion,
  cream,
  serum,
  gift,
  bomb,
}
