# 小游戏素材

按 375px 设计宽度整理。尺寸建议指显示尺寸，PNG 保留更高分辨率。除背景外，所有图片均有透明通道。分数、时间、加减分、弹窗标题和按钮文字由页面动态显示。

## 场景和花篮

- `scene/garden.jpg` 为 941 × 1672 的纯背景，已包含两侧花枝、云朵与底部草地。接近 9:16 时可按屏幕铺满。长屏需要保留上下装饰时，建议仅拉伸中间无装饰的天空区域。
- `basket/whole.png` 为完整花篮，建议显示为 80 × 40px，水平居中起步，底部留约 32px 并考虑安全区。
- 需要入篮遮挡时，改用 `basket/back.png` 和 `basket/front.png`。两层均为 320 × 160，使用同一位置、锚点和缩放比例。按后层、入篮产品、前层、接取特效的顺序叠放。两层接缝保留少量重叠以减少缩小后的透缝。不要单独裁掉透明边距。
- 篮口中心约在花篮图像宽度的 50%、高度的 17% 处，可作为特效原点。篮子移动、回弹和受击抖动时同步移动两层。

## 掉落物

所有掉落物均为正向图像，按比例缩放，避免统一拉伸成正方形。可在运行时轻微旋转。

| 文件 | 内容 | 建议显示高度 |
| --- | --- | --- |
| `items/lipstick.png` | 口红 | 32px |
| `items/cream.png` | 面霜 | 26px |
| `items/lotion.png` | 紫色泵瓶 | 34px |
| `items/cleanser.png` | 洁面乳 | 33px |
| `items/serum.png` | 滴管精华 | 34px |
| `items/gift.png` | 神秘礼盒 | 30px |
| `items/bomb.png` | 卡通炸弹 | 32px |

## 界面与粒子

- `ui/star.png` 用于分数。生命状态用 `ui/heart.png`、`ui/heart-empty.png`，建议宽 20px。
- `ui/clock.png`、`ui/pause.png`、`ui/resume.png` 建议宽 24px。交互热区可大于图标。
- `ui/dialog.png` 可供暂停和结算共用，建议宽 290px。内容避开顶部蝴蝶结和底部草地。`ui/button-primary.png` 和 `ui/button-secondary.png` 是独立按钮底图，建议宽 176px。
- `particles/glint.png` 为浮动分值两侧的星芒，`particles/daisy.png` 和 `particles/petal.png` 可作为额外的接取或结算粒子。

## 交互序列帧

每组由同名 PNG 和 JSON 组成，保持二者同目录。每张图集 4 列 2 行，从左到右、从上到下共 8 帧。JSON 的 animations 按播放顺序引用 000 至 007 帧。均使用中心锚点、单次播放，结束后隐藏。以下时长是建议值，未写入图集。

| 图集 | 动画名 | 单帧尺寸 | 建议显示宽度 | 建议总时长 |
| --- | --- | --- | --- | --- |
| `fx/collect.json` | collect | 192 × 192 | 80px | 320ms |
| `fx/poof.json` | poof | 192 × 192 | 96px | 400ms |
| `fx/life-loss.json` | life-loss | 128 × 128 | 54px | 480ms |

接住产品时在篮口播放 collect，加分文字另置于上方。接到炸弹时在篮口播放 poof，同时以 life-loss 替换扣除的那颗爱心，播完切换为空心状态。最后两帧保留少量星点或碎片，避免停在末帧。
