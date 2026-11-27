// Flat config for Torchpass (v1.6.3). The repo previously linted with an
// eslint resolved from a PARENT project's node_modules (binary and config we
// did not own) — CI's npm ci correctly had no eslint at all, so the lint gate
// exited 127 there. Now the tooling is owned: explicit devDependencies and an
// explicit config.
//
// Rule policy: match the permissiveness the 412-test suite was validated
// under (the borrowed config disabled most style rules), then TIGHTEN
// INCREMENTALLY — a ratchet, never a big-bang reformat.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      '.baton/**',
      'project-memory/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // TypeScript — permissive for now (matches the validated baseline);
      // tighten incrementally with test coverage in place.
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-require-imports': 'off',

      // Core JS — same permissive baseline as the validated config.
      'prefer-const': 'off',
      'no-unused-vars': 'off',
      'no-console': 'off',
      'no-debugger': 'off',
      'no-empty': 'off',
      'no-irregular-whitespace': 'off',
      'no-case-declarations': 'off',
      'no-fallthrough': 'off',
      'no-mixed-spaces-and-tabs': 'off',
      'no-redeclare': 'off',
      'no-undef': 'off',
      'no-unreachable': 'off',
      'no-useless-escape': 'off',
      'no-control-regex': 'off',
    },
  },
);
