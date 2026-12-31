import js from '@eslint/js'
import globals from 'globals'

const readonly = (names) => Object.fromEntries(names.split(' ').map((name) => [name, 'readonly']))
export default [
  { ignores: ['dist/**', 'offline/**', '.cache/**'] },
  js.configs.recommended,
  {
    rules: {
      'prefer-const': 'error',
      'no-var': 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-irregular-whitespace': ['error', { skipStrings: true, skipTemplates: true }],
    },
  },
  { files: ['tests/e2e/*.cjs'], languageOptions: { globals: globals.browser } },
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['**/*.cjs', 'tests/**/*.js'], languageOptions: { globals: globals.node } },
  {
    // fixture.cjs と stress.cjs がテスト用コードをゲーム本体やエンジンと結合する。
    files: ['tests/integration/**', 'tests/helpers/**', 'tests/stress/**'],
    languageOptions: {
      globals: {
        ...readonly(
          'M Match Rival stub table tableRules gameRules modes assign loadProfiles drawProfiles hand list normalize allowed locate forecast kind triplets growingStage suitStage seaReady seaStage prepareSea beginRidge drawRidge openEffects powerState discardHint tenpaiGuide notice used',
        ),
        ...Object.fromEntries(
          'game b cpu mode enabled profiles started notifyCPU selected announce'
            .split(' ')
            .map((name) => [name, 'writable']),
        ),
      },
    },
  },
  {
    files: ['tests/integration/matches.test.js', 'tests/stress/stress.js'],
    languageOptions: {
      globals: {
        ...readonly('Audit checkRecord resetAudit events stats activations'),
        seed: 'writable',
      },
    },
  },
  {
    files: ['tests/helpers/audit.js'],
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^(Audit|checkRecord|resetAudit)$' }],
    },
  },
  {
    files: ['tests/stress/xiangting-cache.js'],
    languageOptions: { globals: readonly('mianzi _xiangting') },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^xiangting$' }],
    },
  },
]
