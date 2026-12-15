import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'

// Same rule as Keimelion-Web: colours come from the copied design tokens.
const HEX_COLOR_PATTERN = '/#[0-9a-fA-F]{3,8}\\b/'
const HEX_COLOR_MESSAGE = 'Use a design token from src/styles/tokens.css instead of a hex colour.'

export default defineConfig(
  {
    ignores: ['.output/**', '.wxt/**', 'coverage/**', 'temp/**', 'eslint.config.js'],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=${HEX_COLOR_PATTERN}]`, message: HEX_COLOR_MESSAGE },
        { selector: `TemplateElement[value.raw=${HEX_COLOR_PATTERN}]`, message: HEX_COLOR_MESSAGE },
      ],
    },
  },
  {
    // Copied from Keimelion-Web, which keeps this exception for its shadcn-based ui kit.
    files: ['src/components/ui/**'],
    rules: {
      '@typescript-eslint/no-deprecated': 'off',
    },
  },
)
