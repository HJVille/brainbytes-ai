module.exports = {
  env: { node: true, es2021: true, commonjs: true, jest: true },
  extends: ['eslint:recommended'],
  parserOptions: { ecmaVersion: 2021 },
  rules: {
    'no-undef': 'error',
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    'no-console': 'warn',
    semi: ['error', 'always'],
    quotes: ['warn', 'single', { avoidEscape: true }],
    eqeqeq: ['error', 'always'],
    'no-var': 'error',
    'prefer-const': 'warn',
  },
};