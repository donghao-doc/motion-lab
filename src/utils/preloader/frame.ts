import { reqAssetBlob } from './request'

const files = import.meta.glob<string>('@/assets/frame-animation/*/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

// 根据源文件名排序，避免生产构建的哈希文件名改变播放顺序
export const frameEntries = Object.entries(files).sort(([a], [b]) => a.localeCompare(b))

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
