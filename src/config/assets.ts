/** 按 COS 中相对于 src/assets 的对象路径生成图片地址 */
export function getImageUrl(path: string) {
  return `${import.meta.env.VITE_COS_ORIGIN}/src/assets/${path}`
}

// 启动页与首页展示同一张标志
export const logoUrl = getImageUrl('home/logo.webp')
