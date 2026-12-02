module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        // targets 读取 .browserslistrc
        useBuiltIns: 'usage', // 按代码实际用到的特性，自动注入 core-js 垫片
        corejs: { version: 3, proposals: false },
        bugfixes: true,
      },
    ],
  ],
};
