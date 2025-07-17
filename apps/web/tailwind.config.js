const designSystemConfig = require('../../packages/design-system/tailwind.config.js');

module.exports = {
  presets: [designSystemConfig],
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/design-system/**/*.{ts,tsx}',
  ],
  plugins: [],
};
