import { AnimatedSprite, Application, Texture } from 'pixi.js'

/** 待机和已连接循环播放，另两段分别处理出仓和回仓 */
type Clip = 'idle' | 'connect' | 'connected' | 'disconnect'

const files = import.meta.glob<string>('@/assets/frame-animation/*/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

// 素材使用三位帧号，按路径排序即可维持原始播放顺序
const entries = Object.entries(files).sort(([a], [b]) => a.localeCompare(b))
const nextClip: Record<Clip, Clip> = {
  idle: 'connect',
  connect: 'connected',
  connected: 'disconnect',
  disconnect: 'idle',
}

/** 以页面为单位缓存压缩文件，限制同时驻留的解码纹理 */
export async function createFrameAnimationPlayer(host: HTMLElement, signal: AbortSignal) {
  const app = new Application()
  const cache = new Map<string, Blob>()
  const textures = new Set<Texture>()
  // 单层透明序列无需叠加特效，使用 Pixi 的 Canvas 渲染器避免额外的全组显存副本
  const size = 384
  await app.init({
    preference: 'canvas',
    width: size,
    height: size,
    backgroundAlpha: 0,
    autoStart: false,
  })

  if (signal.aborted) {
    app.destroy(true)
    return
  }

  /** 释放上一段的底层位图，避免反复连接时累积内存 */
  function release(texture: Texture) {
    const bitmap = texture.source.resource as ImageBitmap
    texture.destroy(true)
    bitmap.close()
    textures.delete(texture)
  }

  /** 下载静态帧并保留压缩数据，重播时只重新解码 */
  async function reqFrame(url: string) {
    const cached = cache.get(url)
    if (cached) return cached
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error('耳机序列帧加载失败')
    const blob = await response.blob()
    cache.set(url, blob)
    return blob
  }

  /** 并行解码时按原始索引回填，防止网络响应顺序影响动作轨迹 */
  async function loadClip(clip: Clip) {
    const urls = entries.filter(([path]) => path.includes(`/${clip}/`))
    const frames: Texture[] = []
    let cursor = 0

    /** 每次只领取一个帧号，解码完成再领取下一帧 */
    async function decode() {
      while (cursor < urls.length && !signal.aborted) {
        const index = cursor++
        const [, url] = urls[index]!
        const blob = await reqFrame(url)
        const bitmap = await createImageBitmap(blob, {
          resizeWidth: size,
          resizeHeight: size,
          resizeQuality: 'high',
        })
        if (signal.aborted) {
          bitmap.close()
          return
        }
        const texture = Texture.from(bitmap, true)
        textures.add(texture)
        frames[index] = texture
      }
    }
    await Promise.all(Array.from({ length: 6 }, decode))
    return frames
  }

  /** 后台暂停独立时钟，恢复时从当前帧继续播放 */
  function syncPlayback() {
    if (document.hidden) app.stop()
    else app.start()
  }

  const sprite = new AnimatedSprite({ textures: [Texture.EMPTY], autoUpdate: false })
  signal.addEventListener('abort', () => {
    document.removeEventListener('visibilitychange', syncPlayback)
    // 离页时解除对单次动作结束事件的等待
    sprite.onComplete?.()
    app.destroy(true, { children: true })
    textures.forEach(release)
    cache.clear()
  }, { once: true })

  app.stage.addChild(sprite)
  app.ticker.add((ticker) => sprite.update(ticker))
  let current: Texture[] = []
  let upcoming: Clip = 'idle'
  let pending = loadClip(upcoming).catch(() => null)

  /** 单次动作播完后再切入对应的循环，下一段未就绪时保持当前画面 */
  async function playNext() {
    const clip = upcoming
    const frames = await pending
    if (signal.aborted) return
    if (!frames?.length) throw new Error('耳机动画准备失败')
    sprite.textures = frames
    sprite.width = size
    sprite.height = size
    sprite.loop = clip === 'idle' || clip === 'connected'
    current.forEach(release)
    current = frames
    sprite.play()
    upcoming = nextClip[clip]
    pending = loadClip(upcoming).catch(() => null)

    if (!sprite.loop) {
      await new Promise<void>((resolve) => {
        sprite.onComplete = resolve
      })
      sprite.onComplete = undefined
    }
  }

  await playNext()
  if (signal.aborted) return
  app.render()
  host.appendChild(app.canvas)
  document.addEventListener('visibilitychange', syncPlayback)
  syncPlayback()

  return {
    /** 连接或断开后，等待对应的常驻动画接管画布 */
    async transition() {
      await playNext()
      if (!signal.aborted) await playNext()
    },
  }
}
