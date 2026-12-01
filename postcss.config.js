export default {
  plugins: {
    'postcss-px-to-viewport': {
      unitToConvert: 'px',    // 待转换的源单位
      viewportWidth: 375,     // 设计稿宽度，单位为 px
      unitPrecision: 5,       // 转换结果最多保留 5 位小数
      propList: ['*'],        // 所有 CSS 属性均可参与转换
      viewportUnit: 'vw',     // 布局尺寸按视口宽度换算
      fontViewportUnit: 'vw', // 字体相关属性按视口宽度换算
      selectorBlackList: [],  // 选择器排除列表，留空时全部参与转换
      minPixelValue: 1,       // 保留绝对值不超过 1px 的尺寸
      mediaQuery: false,      // 保留媒体查询内声明的 px 值
      replace: true,          // 用换算后的值替换原始 px 值
      exclude: [],            // 文件排除规则，留空以转换 node_modules 中导入的样式
      landscape: false,       // 沿用同一个基准宽度，横屏不生成额外规则
    },
  },
}
