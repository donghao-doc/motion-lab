import { getImageUrl } from '@/config/assets'
import type { SlotPrize } from '../types.ts'

// 顺序对应设计稿中的五行奖品，图片与名称使用同一张透明素材
export const slotPrizes: readonly SlotPrize[] = [
  { id: 'smartwatch', name: '智能手表' },
  { id: 'smart-speaker', name: '智能音箱' },
  { id: 'instant-camera', name: '拍立得' },
  { id: 'headphones', name: '头戴耳机' },
  { id: 'aroma-diffuser', name: '香薰礼盒' },
  { id: 'potted-plant', name: '绿植盆栽' },
  { id: 'earbuds', name: '无线耳机' },
  { id: 'coffee', name: '咖啡饮品' },
  { id: 'gift-box', name: '惊喜礼盒' },
  { id: 'power-bank', name: '充电宝' },
  { id: 'cake', name: '蛋糕甜点' },
  { id: 'neck-pillow', name: '旅行颈枕' },
  { id: 'voucher-50', name: '50 元券' },
  { id: 'voucher-20', name: '20 元券' },
  { id: 'voucher-10', name: '10 元券' },
].map(({ id, name }) => ({
  id,
  name,
  image: getImageUrl(`slot-lottery/prize-${id}.png`),
}))

/** 为每列补齐完整奖池，并使初始正面五个位置对应设计稿 */
export function createReelPrizes(columnIndex: number): readonly SlotPrize[] {
  const column = slotPrizes.filter((_, index) => index % 3 === columnIndex)
  const [top, upper, center, lower, bottom] = column
  if (!top || !upper || !center || !lower || !bottom) {
    throw new Error('滚轮初始奖品配置不完整')
  }

  const columnIds = new Set(column.map((prize) => prize.id))
  const others = slotPrizes.filter((prize) => !columnIds.has(prize.id))

  // 补充五个重复面片形成 20 面圆柱，减轻上下奖品的透视压缩
  // 正角度的面片位于中央上方，末尾两个面片衔接在中央下方
  return [center, upper, top, ...others, ...column, bottom, lower]
}
