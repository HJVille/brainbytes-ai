module.exports = {
  env: { browser: true, es2021: true, node: true, jest: true },
  extends: ['eslint:recommended'],
  parserOptions: {
    ecmaVersion: 2021,
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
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
