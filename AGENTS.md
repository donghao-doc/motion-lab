# motion-lab 项目协作说明

## 项目定位与现状

- `motion-lab` 是面向手机浏览器的移动端 H5 项目，以 375px 为设计稿基准。
- 技术栈为 Vue 3、TypeScript、Vite、Vue Router、Vant 4 和 SCSS，使用 pnpm 管理依赖。
- 新对话可直接沿用本文件中的项目背景和约定。业务流程和交互以用户当前任务为准。

## 目录与路由

- 页面按功能分目录，使用 `src/views/<page-name>/index.vue`，例如 `src/views/home/index.vue`。

## 样式与移动端适配

- 组件样式写在 `.vue` 文件的 `<style scoped lang="scss">` 样式块中，禁止为组件单独创建 `.scss` 文件。
- 样式单位优先使用 `px`。按 375px 设计稿填写布局和字体值，由 `postcss.config.js` 中的 `postcss-px-to-viewport` 转换为 `vw`。
- `exclude` 保持为空数组，让 `node_modules` 中实际引入的样式也参与换算。
- Vant 的组件、函数式 API 和对应样式由 `vite.config.ts` 中的 `VantResolver` 按需引入。模板可直接使用 `VanButton` 等组件。沿用按需配置，避免额外全量引入 Vant 样式。
- `src/components.d.ts` 和 `src/auto-imports.d.ts` 由插件生成。
