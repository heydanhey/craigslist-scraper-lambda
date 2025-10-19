import js from '@eslint/js';
import prettier from 'eslint-plugin-prettier';
import prettierConfig from 'eslint-config-prettier';

export default [
  js.configs.recommended,
  prettierConfig,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        module: 'readonly',
        require: 'readonly',
        exports: 'readonly',
        global: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
      },
    },
    plugins: {
      prettier,
    },
    rules: {
      'prettier/prettier': 'error',
      'no-console': 'off', // Allow console.log in Lambda
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'prefer-const': 'error',
      'no-var': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error',
    },
  },
  {
    ignores: [
      'node_modules/',
      '.serverless/',
      '.env*',
      '*.log',
      '.DS_Store',
      '.vscode/',
      '.idea/',
      '*.swp',
      '*.swo',
      '*~',
      'coverage/',
      '.nyc_output/',
      '.cache/',
      '.parcel-cache/',
      '.next/',
      '.nuxt/',
      '.vuepress/dist/',
      '.fusebox/',
      '.dynamodb/',
      '.tern-port',
      '.aws/',
    ],
  },
];
