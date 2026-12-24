import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fundProgress, parseGoal } from '../src/lib/fund-progress.ts'

describe('fundProgress', () => {
  it('computes percent and remaining', () => {
    assert.deepEqual(fundProgress(2500, 10000), { percent: 25, remaining: 7500, reached: false, hasGoal: true })
  })
  it('rounds down so a fund never shows 100% before it is reached', () => {
    assert.equal(fundProgress(9999, 10000).percent, 99)
    assert.equal(fundProgress(9999, 10000).reached, false)
  })
  it('caps at 100 and marks the goal reached when over-funded', () => {
    const p = fundProgress(12000, 10000)
    assert.equal(p.percent, 100)
    assert.equal(p.remaining, 0)
    assert.equal(p.reached, true)
  })
  it('shows no progress when there is no goal', () => {
    assert.deepEqual(fundProgress(500, 0), { percent: 0, remaining: 0, reached: false, hasGoal: false })
  })
  it('ignores a negative raised total', () => {
    assert.equal(fundProgress(-50, 1000).percent, 0)
  })
})

describe('parseGoal', () => {
  it('treats empty as no goal', () => {
    assert.equal(parseGoal(''), 0)
    assert.equal(parseGoal('  '), 0)
  })
  it('reads numbers', () => {
    assert.equal(parseGoal('15000'), 15000)
    assert.equal(parseGoal('99.5'), 99.5)
  })
})
