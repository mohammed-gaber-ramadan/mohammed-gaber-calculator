import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import { builtinModules } from 'node:module';

/**
 * Layer rules from CLAUDE.md: each layer imports only the layers listed before it.
 * domain: nothing outside the domain. workflow: domain. data: domain. ui: everything.
 */
const layerImport = (layers, message) => ({
  regex: `(^|/)(${layers.join('|')})(/|$)`,
  message,
});
const reactImports = {
  group: ['react', 'react/*', 'react-dom', 'react-dom/*'],
  message: 'Only the UI layer may use React.',
};
// The app entry point lives at the src root; no layer below the UI may reach it.
const appEntryImport = { regex: '^(\\.\\./)+main(\\.tsx?)?$', message: 'Only the UI layer may import the app entry.' };
// "No I/O": Node built-in modules are as off-limits as browser APIs.
// Anchored regex, not a gitignore-style group: Node has a built-in called "domain",
// and a group pattern would also match our own ../domain folder.
const nodeBuiltins = {
  regex: `^(node:.*|(${builtinModules.filter((name) => !name.startsWith('node:')).join('|')})(/.*)?)$`,
  message: 'The domain and workflow layers do no I/O.',
};
const browserGlobals = [
  'window',
  'document',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'navigator',
  'location',
  'history',
  'fetch',
  'XMLHttpRequest',
  'globalThis',
  'self',
].map((name) => ({ name, message: 'Only the UI and data layers may use browser APIs.' }));

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results', 'transcripts', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
      globals: { ...globals.browser, ...globals.node },
    },
  },
  // Plain JavaScript helper scripts (scripts/*.mjs) are outside the TypeScript project, so they get the
  // JavaScript rules without the type-aware ones.
  { files: ['scripts/**/*.mjs'], ...tseslint.configs.disableTypeChecked },
  {
    files: ['**/*.{ts,tsx}'],
    ...react.configs.flat.recommended,
    settings: { react: { version: 'detect' } },
  },
  { files: ['**/*.{ts,tsx}'], ...react.configs.flat['jsx-runtime'] },
  { files: ['**/*.{ts,tsx}'], ...jsxA11y.flatConfigs.strict },
  { files: ['**/*.{ts,tsx}'], ...reactHooks.configs.flat['recommended-latest'] },
  { files: ['src/**/*.tsx'], ...reactRefresh.configs.vite },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      // CLAUDE.md: all user-entered text is rendered as text.
      'react/no-danger': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    files: ['src/domain/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            reactImports,
            nodeBuiltins,
            appEntryImport,
            layerImport(['workflow', 'data', 'ui'], 'The domain layer imports nothing outside the domain.'),
          ],
        },
      ],
      'no-restricted-globals': ['error', ...browserGlobals],
    },
  },
  {
    files: ['src/workflow/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            reactImports,
            nodeBuiltins,
            appEntryImport,
            layerImport(['data', 'ui'], 'The workflow layer imports only the domain (use the PlanRepository interface).'),
          ],
        },
      ],
      'no-restricted-globals': ['error', ...browserGlobals],
    },
  },
  {
    files: ['src/data/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            reactImports,
            appEntryImport,
            layerImport(['workflow', 'ui'], 'The data layer imports only the domain.'),
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.js'],
    ...tseslint.configs.disableTypeChecked,
  },
);
