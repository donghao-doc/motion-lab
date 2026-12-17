import { frameEntries, reqFrame } from './frame'
import { gameUrls, preloadGameImage } from './game'

/** 按资源地址执行单项加载，完成后由队列累计进度 */
type LoadAsset = (url: string) => Promise<void>

/** 失败后自动重试两次，每次重新计算超时 */
async function loadWithRetry(url: string, load: LoadAsset) {
  for (let attempt = 0; ; attempt++) {
    try {
      await load(url)
      return
    } catch (error) {
      if (attempt === 2) throw error
      await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)))
    }
  }
}

/** 按两组文件体积近似分配进度，失败后等待在途任务结束再允许重试 */
export async function preload(onProgress: (percent: number) => void) {
  let failed = false
  let completed = 0

  /** 每个工作循环只在上一项完成后领取下一项 */
  function workers(urls: string[], limit: number, weight: number, load: LoadAsset) {
    let cursor = 0
    return Array.from({ length: limit }, async () => {
      while (!failed && cursor < urls.length) {
        const url = urls[cursor++]!
        try {
          await loadWithRetry(url, load)
          completed += weight / urls.length
          onProgress(Math.min(99, Math.floor(completed)))
        } catch (error) {
          failed = true
          throw error
        }
      }
    })
  }

  const results = await Promise.allSettled([
    ...workers(frameEntries.map(([, url]) => url), 6, 95, reqFrame),
    ...workers(gameUrls, 2, 5, preloadGameImage),
  ])
  const failure = results.find(result => result.status === 'rejected')
  if (failure) throw failure.reason
  onProgress(100)
}
