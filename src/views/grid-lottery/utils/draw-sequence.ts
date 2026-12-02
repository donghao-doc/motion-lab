/** 九宫格外圈高亮的一步，用于控制位置及加减速节奏 */
export interface DrawStep {
  // 顺时针奖品索引，不包含中央抽奖按钮
  index: number
  // 当前奖品保持高亮的时间，单位为毫秒
  delay: number
}

/** 生成至少三圈的顺时针路径，先加速后减速并准确停在目标奖品 */
export function createDrawSequence(startIndex: number, targetIndex: number): DrawStep[] {
  if (
    !Number.isInteger(startIndex) ||
    !Number.isInteger(targetIndex) ||
    startIndex < -1 ||
    startIndex > 7 ||
    targetIndex < 0 ||
    targetIndex > 7
  ) {
    throw new RangeError('奖品索引必须位于九宫格外圈，初始位置允许为 -1')
  }

  // 初始位置 -1 代表尚未高亮，第一步从左上角开始
  const distance = (targetIndex - startIndex + 8) % 8
  const totalSteps = 24 + distance

  return Array.from({ length: totalSteps }, (_, step) => {
    const slowingProgress = Math.max(0, (step - (totalSteps - 8)) / 7)
    const delay = step >= totalSteps - 8
      ? 80 + Math.round(220 * slowingProgress ** 2)
      : Math.max(65, 150 - step * 17)

    return { index: (startIndex + step + 1) % 8, delay }
  })
}
