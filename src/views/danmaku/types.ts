/** 用户输入或预设的图片评论 */
export interface DanmakuMessage {
  // 消息的唯一标识，发送新消息时保留已有消息标识
  id: number
  // 在图片上以纯文本展示的评论内容
  text: string
  // 用户发送的弹幕使用蓝色强调
  own: boolean
}
