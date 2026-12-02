module.exports = {
  plugins: [
    // 把 CSS 变量 var(--x) 在构建时替换成具体值（IE11 不支持变量），
    // 并自动补浏览器前缀（flex 等），targets 读取 .browserslistrc
    [
      'postcss-preset-env',
      {
        stage: 2,
        features: {
          'custom-properties': { preserve: false }, // 内联变量值，去掉 var()
        },
      },
    ],
  ],
};
