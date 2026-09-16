module.exports = {
  presets: ['module:@react-native/babel-preset'],
  env: {
    development: {
      plugins: [
        [
          'module:react-native-dotenv',
          {
            moduleName: '@env',
            path: '.env.development',
          },
        ],
      ],
    },
    production: {
      plugins: [
        [
          'module:react-native-dotenv',
          {
            moduleName: '@env',
            path: '.env',
          },
        ],
      ],
    },
  },
  plugins: [['module:react-native-dotenv']],
};
