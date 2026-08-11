import eslint from '@eslint/js'
import browserGlobals from 'globals'
import hooks from 'eslint-plugin-react-hooks'
import refresh from 'eslint-plugin-react-refresh'
import typescript from 'typescript-eslint'

const applicationRules = {
  files: ['src/**/*.{ts,tsx}', 'vite.config.ts'],
  extends: [eslint.configs.recommended, ...typescript.configs.recommended],
  languageOptions: {
    ecmaVersion: 'latest',
    globals: browserGlobals.browser,
  },
  plugins: {
    'react-hooks': hooks,
    'react-refresh': refresh,
  },
  rules: {
    ...hooks.configs.recommended.rules,
    'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
  },
}

export default typescript.config({ ignores: ['dist/**', 'coverage/**'] }, applicationRules)
