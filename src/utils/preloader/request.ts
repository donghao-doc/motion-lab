/** 下载完整资源，超时后中止请求，避免重试继续等待同一个图片连接 */
export async function reqAssetBlob(url: string) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`资源请求失败 ${response.status} ${url}`)
    const blob = await response.blob()
    // 资源缺失时静态服务器可能以 200 返回首页 HTML
    if (!blob.size || blob.type.includes('text/html')) throw new Error(`资源文件无效 ${url}`)
    return blob
  } finally {
    clearTimeout(timer)
  }
}
