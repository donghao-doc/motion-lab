// 与原版拨轮保持相同的面片角度和加减速曲线
const angleStep = 18
const acceleration = 1500
const deceleration = 2250
const referenceCruise = 1750
const referenceTurns = 3
const turns = 2
export const spinDuration = 5000

/** 一列拨轮在本轮抽奖中的角度与时间计划 */
export interface ReelSpinPlan {
  // 本轮开始前的角度，单位为度
  start: number
  // 归一化后的中奖落点，供下一轮复用
  target: number
  // 包含完整圈数的最终角度
  end: number
  // 加速结束时的角度
  accelerationEnd: number
  // 减速开始时的角度
  decelerationStart: number
  // 本列从启动到停稳的毫秒数
  duration: number
  // 相对整轮开始时刻的启动延迟，单位为毫秒
  delay: number
}

/** 沿用原版转速与顺序，让最后一列在第 5 秒停稳 */
export function createSpinPlans(
  rotations: readonly number[],
  targetIndices: readonly number[],
): ReelSpinPlan[] {
  const plans = targetIndices.map((targetIndex, columnIndex) => {
    const start = rotations[columnIndex] ?? 0
    const target = -targetIndex * angleStep
    const remainingAngle = ((start - target) % 360 + 360) % 360
    const end = start - 360 * turns - remainingAngle
    const peakSpeed = (360 * referenceTurns + remainingAngle)
      / (referenceCruise + (acceleration + deceleration) / 2)
    const cruiseDuration = referenceCruise - 360 * (referenceTurns - turns) / peakSpeed

    return {
      start,
      target,
      end,
      accelerationEnd: start - peakSpeed * acceleration / 2,
      decelerationStart: end + peakSpeed * deceleration / 2,
      duration: acceleration + cruiseDuration + deceleration,
      delay: 0,
    }
  })
  const [first, middle, last] = plans
  if (!first || !middle || !last || plans.length !== 3) {
    throw new Error('拨轮动画需要三列奖品')
  }

  last.delay = spinDuration - last.duration
  const earliestMiddle = Math.max(0, first.duration - middle.duration)
  const latestMiddle = Math.min(last.delay, spinDuration - middle.duration)
  middle.delay = (earliestMiddle + latestMiddle) / 2
  return plans
}

/** 求解 CSS cubic-bezier 的横坐标，保证 PixiJS 与原版 WAAPI 的速度曲线一致 */
function sampleBezier(progress: number, x1: number, y1: number, x2: number, y2: number) {
  if (progress <= 0) return 0
  if (progress >= 1) return 1
  let low = 0
  let high = 1
  let t = progress

  for (let iteration = 0; iteration < 20; iteration += 1) {
    const inverse = 1 - t
    const x = 3 * inverse * inverse * t * x1 + 3 * inverse * t * t * x2 + t * t * t
    if (Math.abs(x - progress) < 0.0000001) break
    if (x < progress) low = t
    else high = t
    t = (low + high) / 2
  }

  const inverse = 1 - t
  return 3 * inverse * inverse * t * y1 + 3 * inverse * t * t * y2 + t * t * t
}

/** 根据真实经过时间采样角度，帧率变化不会改变转速或累计落点误差 */
export function sampleSpinAngle(plan: ReelSpinPlan, elapsed: number): number {
  const time = elapsed - plan.delay
  if (time <= 0) return plan.start
  if (time >= plan.duration) return plan.end

  if (time < acceleration) {
    const progress = sampleBezier(time / acceleration, 0.11, 0, 0.5, 0)
    return plan.start + (plan.accelerationEnd - plan.start) * progress
  }

  const decelerationTime = plan.duration - deceleration
  if (time < decelerationTime) {
    const progress = (time - acceleration) / (decelerationTime - acceleration)
    return plan.accelerationEnd + (plan.decelerationStart - plan.accelerationEnd) * progress
  }

  const progress = sampleBezier((time - decelerationTime) / deceleration, 0.5, 1, 0.89, 1)
  return plan.decelerationStart + (plan.end - plan.decelerationStart) * progress
}
