// Both apps use the repository's installed ESLint and TypeScript parser.
import { createRequire } from 'node:module';
const webRequire = createRequire(new URL('../screenshot-exact-match/package.json', import.meta.url));
const parser = webRequire('@typescript-eslint/parser');

export default [{
  files: ['**/*.{ts,tsx}'],
  languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
  rules: {
    'no-dupe-keys': 'error',
    'no-duplicate-case': 'error',
    'no-unreachable': 'error',
    'valid-typeof': 'error',
  },
}];
