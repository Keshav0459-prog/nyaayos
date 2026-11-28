import js from '@eslint/js';
import globals from 'globals';
import hooks from 'eslint-plugin-react-hooks';
import importPlugin from 'eslint-plugin-import-x';

export default [
  {
    ignores: ['dist/**', 'node_modules/**', 'server/storage/**', '*.zip', '*.sqlite3']
  },
  {
    files: ['**/*.{js,jsx,cjs,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } }
    },
    settings: {
      'import/resolver': { node: { extensions: ['.js', '.jsx', '.cjs', '.mjs'] } },
      'import-x/resolver': { node: { extensions: ['.js', '.jsx', '.cjs', '.mjs'] } }
    },
    plugins: { 'react-hooks': hooks, import: importPlugin },
    rules: {
      ...js.configs.recommended.rules,
      'no-undef': 'error',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^React$' }],
      'import/no-unresolved': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn'
    }
  }
];
