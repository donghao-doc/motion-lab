# motion-lab

本地开发

```sh
pnpm install
pnpm dev
```

运行 `pnpm build` 执行类型检查并生成生产构建。

## 图片资源

开发和生产环境都从腾讯云 COS 读取图片。`.env` 中的 `VITE_COS_ORIGIN` 为存储桶域名，末尾不带斜杠。
新增或替换图片时，将原图备份在项目外，并上传至 COS 对应路径。构建不会自动上传或检查远程文件。

- 从 `@/config/assets` 导入 `getImageUrl`，例如 `getImageUrl('home/logo.webp')` 对应桶内的 `src/assets/home/logo.webp`。
- 首页缩略图按路由名命名，拨轮奖品图片按 `prize-奖品ID.png` 命名。
- 序列帧位于 `src/assets/frame-animation/片段名/`，每段从 `000.webp` 连续编号。帧数变化时同步更新 `src/utils/preloader/frame.ts`。
- 小游戏图集的两份 JSON 仍随项目构建。启动时仍会预加载全部序列帧和小游戏图片。
- `src/assets/*` 和 `public/favicon.svg` 允许匿名读取，请勿在这些路径存放私有文件。
- 变更开发端口或站点域名后，需在 COS 跨域规则中添加对应来源，才能读取序列帧和纹理。
