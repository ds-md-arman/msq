import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildReportHtml, escapeHtml } from '../src/lib/report-html.ts'
import { pickPageSlices } from '../src/lib/page-breaks.ts'

describe('escapeHtml', () => {
  it('escapes markup so a family name cannot inject HTML', () => {
    assert.equal(escapeHtml(`<img src=x onerror="a()">&'`), '&lt;img src=x onerror=&quot;a()&quot;&gt;&amp;&#39;')
  })
})

describe('buildReportHtml', () => {
  const html = buildReportHtml(
    {
      heading: ['Masjid <One>', '', 'Dhaka'],
      title: 'Collections',
      columns: ['Family', 'Amount'],
      rows: [['A & B', '৳500'], ['C', '৳50']],
      totals: ['Total', '৳550'],
      numericColumns: [1],
    },
    'bn',
  )
  it('contains the rows, the total and right-aligned numbers', () => {
    assert.match(html, /<td>A &amp; B<\/td>/)
    assert.match(html, /<td class="num">৳500<\/td>/)
    assert.match(html, /class="total"/)
    assert.match(html, /<html lang="bn">/)
  })
  it('escapes the heading and skips empty heading lines', () => {
    assert.match(html, /Masjid &lt;One&gt;/)
    assert.equal((html.match(/class="line"/g) ?? []).length, 1)
  })
})

describe('pickPageSlices', () => {
  it('returns one page when everything fits', () => {
    assert.deepEqual(pickPageSlices(500, 1000, [100, 200]), [{ start: 0, end: 500 }])
  })
  it('cuts at the last row boundary that fits', () => {
    const slices = pickPageSlices(2500, 1000, [300, 600, 950, 1300, 1900, 2400])
    assert.deepEqual(slices, [
      { start: 0, end: 950 },
      { start: 950, end: 1900 },
      { start: 1900, end: 2500 },
    ])
  })
  it('cuts at the page limit when no row boundary fits', () => {
    assert.deepEqual(pickPageSlices(1500, 1000, []), [{ start: 0, end: 1000 }, { start: 1000, end: 1500 }])
  })
  it('never makes an empty or backwards slice', () => {
    for (const s of pickPageSlices(5000, 700, [10, 20, 30, 700, 1400, 2100])) assert.ok(s.end > s.start)
  })
  it('handles bad input', () => {
    assert.deepEqual(pickPageSlices(0, 100, []), [])
    assert.deepEqual(pickPageSlices(100, 0, []), [])
  })
})
