// 运动与碰撞均使用 375px 宽的逻辑坐标，纵向进度按当前屏幕高度映射
export const width = 375
export const basketWidth = 80
export const duration = 60_000
export const lives = 3

// 高度包含素材透明边距，分值为连击和冲刺加成前的基础分
export const items = {
  lipstick: { name: '口红', height: 32, points: 10 },
  cleanser: { name: '洁面乳', height: 33, points: 20 },
  lotion: { name: '爽肤水', height: 34, points: 30 },
  cream: { name: '面霜', height: 26, points: 50 },
  serum: { name: '精华液', height: 34, points: 100 },
  gift: { name: '礼盒', height: 30, points: 200 },
  bomb: { name: '炸弹', height: 32, points: -50 },
}

/** 可在花篮上方生成的物件标识 */
export type Item = keyof typeof items

/** 掉落物从出场到穿过篮口的时间线，统一使用局内毫秒数 */
export interface Drop {
  // 决定图标和计分规则
  type: Item
  // 中心横坐标
  x: number
  // 从顶部出现的时刻
  start: number
  // 中心抵达篮口的时刻
  arrival: number
}

// 每一波错开生成两个物件，分阶段缩短波次间隔和飞行时间
const stages = [
  {
    start: 0,
    interval: 800,
    fall: 3500,
    danger: 0.08,
  },
  {
    start: 10000,
    interval: 650,
    fall: 3000,
    danger: 0.13,
  },
  {
    start: 25000,
    interval: 500,
    fall: 2500,
    danger: 0.17,
  },
  {
    start: 40000,
    interval: 400,
    fall: 2200,
    danger: 0.20,
  },
  {
    start: 50000,
    interval: 320,
    fall: 1800,
    danger: 0.22,
  },
]

/** 先决定是否生成炸弹，再按产品权重抽取，冲刺阶段提高稀有品占比 */
function pickItem(danger: number, sprint: boolean): Item {
  if (Math.random() < danger) return 'bomb'
  const roll = Math.random() * (sprint ? 90 : 83)
  if (roll < 25) return 'lipstick'
  if (roll < 45) return 'cleanser'
  if (roll < 60) return 'lotion'
  if (roll < 72) return 'cream'
  if (roll < (sprint ? 85 : 80)) return 'serum'
  return 'gift'
}

/** 连击每五次提升一档，达到二十次后保持双倍 */
export function multiplier(combo: number) {
  return [1, 1.2, 1.5, 1.8, 2][Math.min(4, Math.floor(combo / 5))]!
}

/** 单局规则独立于渲染帧率，暂停时不推进局内时间 */
export class Round {
  elapsed = 0
  score = 0
  hearts = lives
  caught = 0
  combo = 0
  bestCombo = 0
  basket = width / 2
  protectedUntil = 0
  drops: Drop[] = []
  private nextSpawn = 0
  private previousLane = -1

  get finished() {
    return this.hearts === 0 || this.elapsed >= duration
  }

  get seconds() {
    return Math.ceil((duration - this.elapsed) / 1000)
  }

  /** 移动时保留完整篮沿，手指反向滑动无需越过屏幕边界 */
  move(distance: number) {
    const edge = basketWidth / 2
    this.basket = Math.max(edge, Math.min(width - edge, this.basket + distance))
  }

  /** 以物件抵达时刻结算，漏掉产品断连击，躲过炸弹不影响连击 */
  private resolve(drop: Drop) {
    const bomb = drop.type === 'bomb'
    if (Math.abs(drop.x - this.basket) > basketWidth / 2 - 4) {
      if (!bomb) this.combo = 0
      return
    }

    if (bomb) {
      if (drop.arrival < this.protectedUntil) return
      this.protectedUntil = drop.arrival + 1000
      this.hearts--
      this.combo = 0
      const penalty = Math.min(this.score, -items.bomb.points)
      this.score -= penalty
      return -penalty
    }

    this.caught++
    this.combo++
    this.bestCombo = Math.max(this.combo, this.bestCombo)
    const bonus = drop.arrival >= duration - 10000 ? 2 : 1
    const points = Math.round(items[drop.type].points * multiplier(this.combo) * bonus)
    this.score += points
    return points
  }

  /** 让连续物件分布在不同列，并平滑改变飞行时长，避免新物件追上前一波 */
  private spawn() {
    const start = this.nextSpawn
    let index = 0
    while (index + 1 < stages.length && start >= stages[index + 1]!.start) index++
    const stage = stages[index]!
    const next = stages[index + 1]
    const progress = next ? (start - stage.start) / (next.start - stage.start) : 0
    const fall = stage.fall + ((next?.fall ?? stage.fall) - stage.fall) * progress
    // 连续两件最多相距四列，给玩家留出追赶下一件产品的时间
    const lanes = Array.from({ length: 8 }, (_, i) => i).filter(i => {
      const distance = Math.abs(i - this.previousLane)
      return this.previousLane < 0 || (distance > 0 && distance <= 4)
    })
    const lane = lanes[Math.floor(Math.random() * lanes.length)]!
    this.previousLane = lane
    this.drops.push({
      type: pickItem(stage.danger, start >= duration - 10000),
      x: (lane + 0.5) * width / 8 + Math.random() * 8 - 4,
      start,
      arrival: start + fall,
    })
    this.nextSpawn += stage.interval / 2
  }

  /** 按时间顺序补算跨帧碰撞，第三次受击后不再结算同一帧的后续物件 */
  advance(ms: number, onCatch: (drop: Drop, delta: number) => void) {
    if (this.finished) return
    const end = Math.min(this.elapsed + ms, duration)
    while (this.nextSpawn <= end) this.spawn()
    while (this.drops.length && this.drops[0]!.arrival <= end) {
      const drop = this.drops.shift()!
      this.elapsed = drop.arrival
      const delta = this.resolve(drop)
      if (delta !== undefined) onCatch(drop, delta)
      if (!this.hearts) return
    }
    this.elapsed = end
  }
}
