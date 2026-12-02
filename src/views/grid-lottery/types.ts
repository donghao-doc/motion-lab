/** 本地抽奖奖品，图案及名称已合并在透明图片中 */
export interface LotteryPrize {
  // 用于图片替代文本、结果播报及弹窗标题的奖品名称
  name: string
  // 已生成的透明奖品图片地址
  image: string
  // 标识未中奖格，使用对应的结果文案
  isEmpty?: boolean
}
