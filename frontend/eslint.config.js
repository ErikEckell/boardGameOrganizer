import javascript from '@eslint/js';
import prettier from 'eslint-config-prettier';
import accessibility from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import typescript from 'typescript-eslint';

const COLOR_PATTERN = '/#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\\b|\\b(rgb|hsl)a?\\(/i';
const COLOR_MESSAGE = 'Use a color from the theme instead of writing it here.';

export default defineConfig(
  globalIgnores(['dist', 'coverage', 'src/api/schema.ts']),
  javascript.configs.recommended,
  typescript.configs.strictTypeChecked,
  reactHooks.configs.flat.recommended,
  accessibility.flatConfigs.recommended,
  {
    languageOptions: {
      globals: globals.browser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'variable', format: ['camelCase', 'PascalCase', 'UPPER_CASE'] },
        { selector: 'typeLike', format: ['PascalCase'] },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@mui/icons-material',
              message: "Import each icon on its own: '@mui/icons-material/Add'.",
            },
            {
              name: '@mui/material',
              message: "Import each component on its own: '@mui/material/Button'.",
            },
          ],
        },
      ],
      'id-length': ['error', { min: 2, properties: 'never' }],
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=${COLOR_PATTERN}]`, message: COLOR_MESSAGE },
        { selector: `TemplateElement[value.raw=${COLOR_PATTERN}]`, message: COLOR_MESSAGE },
      ],
    },
  },
  {
    files: ['src/theme/**'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['eslint.config.js'],
    extends: [typescript.configs.disableTypeChecked],
  },
  prettier,
);
