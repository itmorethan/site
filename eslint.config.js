// ESLint flat config: Vue 3 + TypeScript with type-aware rules.
// Run: `npm run lint` (CI fails on any warning), `npm run lint:fix` for autofixable issues.
import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,mts,vue}'],
  },
  {
    name: 'app/files-to-ignore',
    ignores: ['dist/**', 'coverage/**', 'node_modules/**', '.reference/**', '.impeccable/**'],
  },

  js.configs.recommended,
  pluginVue.configs['flat/recommended'],
  vueTsConfigs.recommendedTypeChecked,

  {
    name: 'app/typescript',
    rules: {
      // Promises must be awaited, returned or explicitly discarded with `void`.
      '@typescript-eslint/no-floating-promises': 'error',
      // Allow async handlers in templates/listeners (`@click="save"`), still catch misuse in conditions.
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      // `value || undefined` on strings is intentional: it drops empty strings from query params.
      '@typescript-eslint/prefer-nullish-coalescing': ['error', { ignorePrimitives: { string: true } }],
      '@typescript-eslint/prefer-optional-chain': 'error',
    },
  },

  {
    name: 'app/general',
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'no-debugger': 'error',
      'prefer-const': 'error',
      'no-var': 'error',
      'object-shorthand': 'warn',
    },
  },

  {
    name: 'app/vue',
    rules: {
      // Formatting is not the linter's job here; keep the rules about correctness and conventions.
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/multiline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
      'vue/html-indent': 'off',
      'vue/html-closing-bracket-newline': 'off',
      'vue/first-attribute-linebreak': 'off',

      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/define-macros-order': ['warn', { order: ['defineModel', 'defineProps', 'defineEmits'] }],
      'vue/no-unused-refs': 'warn',
      'vue/no-useless-v-bind': 'warn',
      'vue/no-v-html': 'warn',
      'vue/require-explicit-emits': 'error',
      'vue/no-required-prop-with-default': 'error',
    },
  },

  {
    // AppIcon renders trusted SVG strings from the local icon registry (src/shared/ui/icons.ts).
    name: 'app/ui-icons',
    files: ['src/shared/ui/AppIcon.vue'],
    rules: { 'vue/no-v-html': 'off' },
  },
)
