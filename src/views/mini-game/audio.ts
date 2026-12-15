const melody = [523, 659, 784, 659, 587, 698, 880, 784, 659, 784, 988, 880, 784, 659, 587, 392]

/** 由开始游戏手势解锁音频，背景音符按局内进度触发，无需额外计时器 */
export class GameAudio {
  private context?: AudioContext
  private beat = -1

  /** 静音、暂停和切后台时同时停止音乐和反馈音 */
  enable(enabled: boolean) {
    if (!enabled) {
      void this.context?.suspend().catch(() => {})
      return
    }
    try {
      this.context ??= new AudioContext()
      void this.context.resume().catch(() => {})
    } catch {
      // 音频受限的内嵌浏览器仍可静音游玩
    }
  }

  /** 用短包络避免音符切换时出现爆音 */
  tone(hz: number, duration = 0.14, volume = 0.07) {
    const ctx = this.context
    if (!ctx || ctx.state !== 'running') return
    const note = ctx.createOscillator()
    const gain = ctx.createGain()
    const time = ctx.currentTime
    note.frequency.value = hz
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(volume, time + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    note.connect(gain).connect(ctx.destination)
    note.start(time)
    note.stop(time + duration)
  }

  /** 最后十秒提高旋律节奏 */
  music(elapsed: number) {
    const beat = elapsed < 50000 ? Math.floor(elapsed / 500) : 100 + Math.floor((elapsed - 50000) / 350)
    if (beat === this.beat) return
    this.beat = beat
    this.tone(melody[beat % melody.length]!, 0.42, 0.022)
  }

  destroy() {
    void this.context?.close()
  }
}
