const babelPresetExpo = require.resolve('babel-preset-expo', {
  paths: [require.resolve('expo')],
});

module.exports = function (api) {
  api.cache(true);
  return {
    presets: [babelPresetExpo],
    plugins: ['react-native-reanimated/plugin'],
  };
};
