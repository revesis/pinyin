module.exports = {
  plugins: [
    // Replace CSS variables var(--x) with literal values at build time (IE11 has no var support),
    // and add vendor prefixes (flex, etc.); targets come from .browserslistrc
    [
      'postcss-preset-env',
      {
        stage: 2,
        features: {
          'custom-properties': { preserve: false }, // inline variable values, drop var()
        },
      },
    ],
  ],
};
