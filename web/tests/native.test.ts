import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { shouldExitOnBack } from '../src/lib/back-button.ts'

describe('shouldExitOnBack', () => {
  it('exits on root with no history', () => {
    assert.equal(shouldExitOnBack('/', false), true)
  })
  it('does not exit on a sub page', () => {
    assert.equal(shouldExitOnBack('/collections', true), false)
  })
  it('does not exit on root when history exists', () => {
    assert.equal(shouldExitOnBack('/', true), false)
  })
})
