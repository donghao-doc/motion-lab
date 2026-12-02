/** 本地抽奖体验中的奖品，与转盘图片的顺时针顺序对应 */
export interface LotteryPrize {
  // 弹窗展示的奖品名称，与转盘内文案保持一致
  name: string
  // 未中奖扇区使用独立的结果提示
  isEmpty?: boolean
}
