/** 老虎机抽奖中的奖品展示数据 */
export interface SlotPrize {
  // 用于滚轮定位和结果匹配的唯一标识
  id: string
  // 用于图片替代文本和中奖结果播报的中文名称
  name: string
  // 包含奖品图案及名称的透明图片地址
  image: string
}
