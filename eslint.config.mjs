// @ts-check
import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'
import globals from 'globals'

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/.turbo/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // 'flat/essential' (no 'flat/recommended'): reglas que evitan bugs reales en
  // templates (v-for sin key, etc.), sin las reglas puramente de formato — esas
  // pelearían con markup preservado tal cual del original (ver IconSprite.vue).
  ...pluginVue.configs['flat/essential'],
  {
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: { parser: tseslint.parser },
    },
  },
  {
    rules: {
      // TypeScript ya cubre esto con más precisión — recomendación oficial de typescript-eslint.
      'no-undef': 'off',
      // Icon/Modal/App son nombres canónicos de este design system.
      'vue/multi-word-component-names': 'off',
    },
  },
  {
    files: ['**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  }
)
