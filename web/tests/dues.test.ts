import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  dueId,
  dueStatus,
  isValidPeriod,
  roundCurrency,
  sumDues,
} from '../src/lib/dues.ts'

describe('due helpers', () => {
  it('builds deterministic due ids', () => {
    assert.equal(dueId('familyA', 'monthly', '2026-12'), 'familyA_monthly_2026-12')
  })

  it('validates monthly periods', () => {
    assert.equal(isValidPeriod('2026-12'), true)
    assert.equal(isValidPeriod('2026-01'), true)
    assert.equal(isValidPeriod('2026-13'), false)
    assert.equal(isValidPeriod('2026-1'), false)
    assert.equal(isValidPeriod(''), false)
  })

  it('derives unpaid, partial, and paid status', () => {
    assert.equal(dueStatus(100, 0), 'unpaid')
    assert.equal(dueStatus(100, 40), 'partial')
    assert.equal(dueStatus(100, 100), 'paid')
    assert.equal(dueStatus(100, 120), 'paid')
  })

  it('sums expected, paid, and outstanding amounts', () => {
    const totals = sumDues([
      { expectedAmount: 100, paidAmount: 40, balance: 60 },
      { expectedAmount: 50, paidAmount: 50, balance: 0 },
      { expectedAmount: 25.5, paidAmount: 10.25, balance: 15.25 },
    ])
    assert.deepEqual(totals, {
      expected: 175.5,
      paid: 100.25,
      outstanding: 75.25,
    })
  })

  it('rounds currency to two decimals', () => {
    assert.equal(roundCurrency(10.005), 10.01)
    assert.equal(roundCurrency(10.004), 10)
  })
})
