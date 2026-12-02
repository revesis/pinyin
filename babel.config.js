module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        // targets come from .browserslistrc
        useBuiltIns: 'usage', // auto-inject core-js polyfills based on features actually used
        corejs: { version: 3, proposals: false },
        bugfixes: true,
      },
    ],
  ],
};
