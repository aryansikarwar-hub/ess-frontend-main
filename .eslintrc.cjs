/* Minimal, non-opinionated lint gate. Extend as the team settles conventions. */
module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  extends: ['eslint:recommended'],
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
  ignorePatterns: ['dist', 'node_modules', '*.cjs'],
  rules: {
    'no-undef': 'off',        // TypeScript handles this
    'no-unused-vars': 'off',  // use @typescript-eslint/no-unused-vars once installed
  },
};
