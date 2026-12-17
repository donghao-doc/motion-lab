import { getImageUrl } from '@/config/assets'
import { reqAssetBlob } from './request'

/** COS 各片段都从 000.webp 开始，按三位帧号连续排列 */
function createFrameUrls(clip: string, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const number = String(index).padStart(3, '0')
    return getImageUrl(`frame-animation/${clip}/${number}.webp`)
  })
}

// 预加载队列和播放器共用同一份片段清单，顺序与原目录排序一致
export const frameUrls = {
  connect: createFrameUrls('connect', 132),
  connected: createFrameUrls('connected', 120),
  disconnect: createFrameUrls('disconnect', 108),
  idle: createFrameUrls('idle', 120),
}

// 跨页面只保留压缩数据，位图由播放器按片段解码和释放
const frames = new Map<string, Blob>()

/** 首次请求时等待完整文件到达后再计入进度 */
export async function reqFrame(url: string) {
  if (!frames.has(url)) frames.set(url, await reqAssetBlob(url))
}

/** 播放器和静态首帧共用同一份压缩文件 */
export function getFrame(url: string) {
  const blob = frames.get(url)
  if (!blob) throw new Error('序列帧尚未加载')
  return blob
}
