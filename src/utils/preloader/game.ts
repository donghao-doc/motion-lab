import { Assets, type Texture } from 'pixi.js'
import { gameArt, textureUrls } from '@/views/mini-game/art'
import { reqAssetBlob } from './request'

// 图集描述随预加载模块一起打包，进入场景时直接使用
export { default as collectData } from '@/assets/mini-game/fx/collect.json'
export { default as poofData } from '@/assets/mini-game/fx/poof.json'

const textures = new Set(Object.values(textureUrls))
export const gameUrls = Object.values(gameArt)

// 界面和 Pixi 使用同一份文件，成功的对象地址与应用文档生命周期一致
const images = new Map<string, string>()

/** 下载并验证小游戏图片，失败时释放临时地址以便原地重试 */
export async function preloadGameImage(url: string) {
  if (images.has(url)) return
  const source = URL.createObjectURL(await reqAssetBlob(url))
  try {
    if (textures.has(url)) {
      // Blob 地址没有文件扩展名，显式指定 Pixi 纹理解析器
      await Assets.load<Texture>({ src: source, parser: 'texture' })
    } else {
      const image = new Image()
      image.src = source
      await image.decode()
    }
    images.set(url, source)
  } catch (error) {
    URL.revokeObjectURL(source)
    throw error
  }
}

/** 仅在加载完成后访问，避免缺少资源时把无效地址传入界面或场景 */
function getSource(url: string) {
  const source = images.get(url)
  if (!source) throw new Error(`小游戏图片尚未加载 ${url}`)
  return source
}

/** 以原有道具名和图层名向界面提供已下载的本地地址 */
export function getGameImages() {
  return Object.fromEntries(
    Object.entries(gameArt).map(([key, url]) => [key, getSource(url)]),
  ) as typeof gameArt
}

/** 场景只读取 Pixi 创建的共享纹理，不重复下载和解码 */
export function getGameTextures() {
  return Object.fromEntries(
    Object.entries(textureUrls).map(([key, url]) => [key, Assets.get<Texture>(getSource(url))]),
  ) as Record<keyof typeof textureUrls, Texture>
}
