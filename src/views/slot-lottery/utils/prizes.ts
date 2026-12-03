import smartwatchUrl from '@/assets/slot-lottery/prize-smartwatch.png'
import speakerUrl from '@/assets/slot-lottery/prize-smart-speaker.png'
import cameraUrl from '@/assets/slot-lottery/prize-instant-camera.png'
import headphonesUrl from '@/assets/slot-lottery/prize-headphones.png'
import diffuserUrl from '@/assets/slot-lottery/prize-aroma-diffuser.png'
import plantUrl from '@/assets/slot-lottery/prize-potted-plant.png'
import earbudsUrl from '@/assets/slot-lottery/prize-earbuds.png'
import coffeeUrl from '@/assets/slot-lottery/prize-coffee.png'
import giftBoxUrl from '@/assets/slot-lottery/prize-gift-box.png'
import powerBankUrl from '@/assets/slot-lottery/prize-power-bank.png'
import cakeUrl from '@/assets/slot-lottery/prize-cake.png'
import pillowUrl from '@/assets/slot-lottery/prize-neck-pillow.png'
import voucher50Url from '@/assets/slot-lottery/prize-voucher-50.png'
import voucher20Url from '@/assets/slot-lottery/prize-voucher-20.png'
import voucher10Url from '@/assets/slot-lottery/prize-voucher-10.png'
import type { SlotPrize } from '../types.ts'

// 顺序对应设计稿中的五行奖品，图片与名称使用同一张透明素材
export const slotPrizes: readonly SlotPrize[] = [
  { id: 'smartwatch', name: '智能手表', image: smartwatchUrl },
  { id: 'smart-speaker', name: '智能音箱', image: speakerUrl },
  { id: 'instant-camera', name: '拍立得', image: cameraUrl },
  { id: 'headphones', name: '头戴耳机', image: headphonesUrl },
  { id: 'aroma-diffuser', name: '香薰礼盒', image: diffuserUrl },
  { id: 'potted-plant', name: '绿植盆栽', image: plantUrl },
  { id: 'earbuds', name: '无线耳机', image: earbudsUrl },
  { id: 'coffee', name: '咖啡饮品', image: coffeeUrl },
  { id: 'gift-box', name: '惊喜礼盒', image: giftBoxUrl },
  { id: 'power-bank', name: '充电宝', image: powerBankUrl },
  { id: 'cake', name: '蛋糕甜点', image: cakeUrl },
  { id: 'neck-pillow', name: '旅行颈枕', image: pillowUrl },
  { id: 'voucher-50', name: '50 元券', image: voucher50Url },
  { id: 'voucher-20', name: '20 元券', image: voucher20Url },
  { id: 'voucher-10', name: '10 元券', image: voucher10Url },
]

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
