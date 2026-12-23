import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildDailySummaryText, summarizeByArea } from '../src/lib/daily-summary.ts'

describe('summarizeByArea', () => {
  it('adds amounts and counts per area, largest first', () => {
    const rows = summarizeByArea([
      { areaId: 'north', amount: 100 },
      { areaId: 'south', amount: 500 },
      { areaId: 'north', amount: 150 },
    ])
    assert.deepEqual(rows, [
      { areaId: 'south', total: 500, count: 1 },
      { areaId: 'north', total: 250, count: 2 },
    ])
  })
  it('returns an empty list for no payments', () => {
    assert.deepEqual(summarizeByArea([]), [])
  })
})

describe('buildDailySummaryText', () => {
  const input = {
    heading: 'Central Mosque',
    title: 'Daily summary',
    dateLabel: '23 Dec 2026',
    totalLabel: 'Total',
    totalAmount: '৳750',
    countLabel: 'Collections',
    count: 3,
    byAreaLabel: 'By area',
    rows: [{ name: 'South', amount: '৳500', count: 1 }, { name: 'North', amount: '৳250', count: 2 }],
  }
  it('lists total, count and each area', () => {
    const text = buildDailySummaryText(input)
    assert.match(text, /Central Mosque/)
    assert.match(text, /Daily summary - 23 Dec 2026/)
    assert.match(text, /Total: ৳750/)
    assert.match(text, /Collections: 3/)
    assert.match(text, /South: ৳500 \(1\)/)
    assert.match(text, /North: ৳250 \(2\)/)
  })
  it('skips the area block when there are no rows', () => {
    assert.equal(buildDailySummaryText({ ...input, rows: [] }).includes('By area'), false)
  })
})
