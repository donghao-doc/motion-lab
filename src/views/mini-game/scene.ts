import { Application, Container, Sprite, Spritesheet, Texture } from 'pixi.js'
import back from '@/assets/mini-game/basket/back.png'
import front from '@/assets/mini-game/basket/front.png'
import collect from '@/assets/mini-game/fx/collect.png'
import poof from '@/assets/mini-game/fx/poof.png'
import collectData from '@/assets/mini-game/fx/collect.json'
import poofData from '@/assets/mini-game/fx/poof.json'
import { icons } from './art'
import { basketWidth, items, width, type Drop, type Round } from './round'

/** 解码当前页面使用的透明素材，避免全局缓存跨页面持有纹理 */
async function loadTextures() {
  const urls = {
    ...icons,
    back,
    front,
    collect,
    poof,
  }
  const keys = Object.keys(urls) as (keyof typeof urls)[]
  const images = await Promise.all(keys.map(async key => {
    const image = new Image()
    image.src = urls[key]
    await image.decode()
    return image
  }))
  return Object.fromEntries(
    keys.map((key, index) => [key, Texture.from(images[index]!, true)]),
  ) as Record<keyof typeof urls, Texture>
}

/** 将掉落进度映射到当前视口。所有动画共享局内时钟，暂停时保持在原帧 */
export async function createScene(host: HTMLElement, signal: AbortSignal) {
  const textures = await loadTextures()
  const app = new Application()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const sheets = {
    collect: new Spritesheet(textures.collect, collectData),
    poof: new Spritesheet(textures.poof, poofData),
  }

  /** 纹理由本场景独占，销毁切片后再释放对应的图集源 */
  function destroy() {
    if (app.renderer) app.destroy(true, { children: true })
    Object.values(sheets).forEach(sheet => sheet.destroy())
    Object.values(textures).forEach(texture => texture.destroy(true))
  }

  try {
    if (!signal.aborted) {
      await app.init({
        width,
        height: 667,
        autoStart: false,
        backgroundAlpha: 0,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        preference: 'webgl',
      })
      sheets.collect.parseSync()
      sheets.poof.parseSync()
    }
  } catch (error) {
    destroy()
    throw error
  }
  if (signal.aborted) {
    destroy()
    return
  }

  const canvas = app.canvas
  canvas.setAttribute('aria-hidden', 'true')
  host.appendChild(canvas)
  const falling = new Container()
  const basket = new Container()
  const inside = new Container()
  const effects = new Container()
  app.stage.addChild(falling, basket, effects)

  function layer(texture: Texture) {
    const sprite = new Sprite(texture)
    sprite.anchor.set(0.5, 1)
    sprite.scale.set(basketWidth / texture.width)
    return sprite
  }
  basket.addChild(layer(textures.back), inside, layer(textures.front))

  let rim = 0
  let tilt = 0
  let lastX = width / 2
  let lastCatch = -Infinity
  let current: Round | undefined
  let tail = 0
  const drops = new Map<Drop, Sprite>()
  const pool: Sprite[] = []
  const animations: ((now: number) => boolean)[] = []

  /** 让画布和 CSS 的安全区保持一致，改变窗口尺寸时不重启游戏 */
  function resize() {
    const scale = width / host.clientWidth
    if (!Number.isFinite(scale)) return
    const height = Math.round(host.clientHeight * scale)
    const safeBottom = parseFloat(getComputedStyle(host).paddingBottom) * scale
    rim = height - Math.max(32, safeBottom + 8) - 33
    app.renderer.resize(width, height)
    // 改变画布尺寸会清空像素，暂停时没有下一次自动绘制
    if (current && !app.ticker.started) {
      draw(current, 0)
      app.render()
    }
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  signal.addEventListener('abort', () => {
    observer.disconnect()
    destroy()
  }, { once: true })

  /** 回收已离屏或完成入篮的产品，同一局和重玩时均复用 */
  function recycle(sprite: Sprite) {
    sprite.removeFromParent()
    pool.push(sprite)
  }

  /** 接住后把产品转入篮沿内侧，并按图集的原始顺序播放反馈 */
  function catchItem(round: Round, drop: Drop) {
    const bomb = drop.type === 'bomb'
    const sprite = drops.get(drop)
    drops.delete(drop)
    lastCatch = drop.arrival
    if (sprite) {
      if (bomb || reduced.matches) recycle(sprite)
      else {
        inside.addChild(sprite)
        const offset = drop.x - round.basket
        const size = sprite.scale.x
        animations.push(now => {
          const t = Math.min(1, (now - drop.arrival) / 150)
          sprite.position.set(offset * (1 - t), -33 + t * 23)
          sprite.scale.set(size * (1 - t))
          if (t === 1) recycle(sprite)
          return t < 1
        })
      }
    }
    if (reduced.matches) return
    const frames = bomb ? sheets.poof.animations.poof : sheets.collect.animations.collect
    const effect = new Sprite(frames[0])
    effect.anchor.set(0.5)
    effect.scale.set((bomb ? 96 : 80) / effect.texture.width)
    effect.x = drop.x
    effects.addChild(effect)
    animations.push(now => {
      const index = Math.floor((now - drop.arrival) / (bomb ? 50 : 40))
      if (index >= frames.length) {
        effect.destroy()
        return false
      }
      effect.texture = frames[index]!
      effect.y = rim - 8
      return true
    })
  }

  /** 未接住的物件穿过篮口后继续落出屏幕，不能从侧面补接 */
  function draw(round: Round, ms: number) {
    current = round
    // 结算时冻结产品位置和分数，只让最后一次命中的特效播完
    if (round.finished) tail = Math.min(500, tail + ms)
    const now = round.elapsed + tail
    for (const drop of round.drops) {
      if (drops.has(drop)) continue
      const sprite = pool.pop() ?? new Sprite()
      sprite.texture = textures[drop.type]
      sprite.scale.set(items[drop.type].height / sprite.texture.height)
      sprite.anchor.set(0.5)
      falling.addChild(sprite)
      drops.set(drop, sprite)
    }
    for (const [drop, sprite] of drops) {
      const progress = (round.elapsed - drop.start) / (drop.arrival - drop.start)
      const y = -18 + progress * (rim + 18)
      if (y > app.screen.height + 20) {
        recycle(sprite)
        drops.delete(drop)
        continue
      }
      sprite.position.set(drop.x, y)
      sprite.rotation = reduced.matches ? 0 : 0.28 * Math.sin(drop.x + progress * 4)
    }
    for (let i = animations.length - 1; i >= 0; i--) {
      if (!animations[i]!(now)) animations.splice(i, 1)
    }

    const speed = (round.basket - lastX) / Math.max(1, ms)
    const target = Math.min(0.1, Math.max(-0.1, speed * 0.18))
    tilt += (target - tilt) * (1 - Math.exp(-ms / 65))
    lastX = round.basket
    const hit = now < round.protectedUntil && tail < 500
    const elapsed = now - lastCatch
    const bounce = !reduced.matches && elapsed < 220 ? Math.sin(elapsed / 220 * Math.PI) : 0
    const shake = hit && !reduced.matches ? Math.sin(now / 14) * bounce * 4 : 0
    basket.position.set(round.basket + shake, rim + 33)
    basket.rotation = reduced.matches ? 0 : tilt
    basket.scale.y = 1 - bounce * 0.1
    basket.alpha = hit && !reduced.matches ? 0.78 + 0.2 * Math.cos(now / 65) : 1
    if (tail === 500) app.stop()
  }

  /** 清除上一局尚未落地的产品和未播完的特效 */
  function reset() {
    for (const sprite of drops.values()) recycle(sprite)
    inside.removeChildren().forEach(child => recycle(child as Sprite))
    effects.removeChildren().forEach(child => child.destroy())
    drops.clear()
    animations.length = 0
    current = undefined
    tail = 0
    tilt = 0
    lastX = width / 2
    lastCatch = -Infinity
  }

  return {
    app,
    draw,
    catchItem,
    reset,
  }
}
