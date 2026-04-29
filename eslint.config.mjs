import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const config = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),

  {
    rules: {
      // Enforce consistent import order
      'import/order': 'off',                          // handled by editor

      // Allow explicit any in a few controlled spots (we use eslint-disable comments)
      '@typescript-eslint/no-explicit-any': 'warn',

      // Unused vars: error except for _ prefixed identifiers
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],

      // Prefer const
      'prefer-const': 'error',

      // No console.log in production code (use lib/logger instead)
      'no-console': ['warn', { allow: ['warn', 'error', 'info', 'debug'] }],
    },
  },

  {
    // Relax rules in test / script files
    files: ['**/*.test.ts', '**/*.test.tsx', 'prisma/**', 'scripts/**'],
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
];

export default config;
