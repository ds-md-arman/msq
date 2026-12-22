import assert from 'node:assert/strict'
import test from 'node:test'
import { REQUIRED, missingEnv } from '../scripts/check-env.mjs'

test('reports all required names when env is empty', () => {
  assert.deepEqual(missingEnv({}), REQUIRED)
})

test('returns nothing when all required names are set', () => {
  const env = Object.fromEntries(REQUIRED.map((n) => [n, 'x']))
  assert.deepEqual(missingEnv(env), [])
})

test('empty string counts as missing', () => {
  const env = Object.fromEntries(REQUIRED.map((n) => [n, 'x']))
  env.VITE_FIREBASE_APP_ID = ''
  assert.deepEqual(missingEnv(env), ['VITE_FIREBASE_APP_ID'])
})
