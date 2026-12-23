import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sortNotices } from '../src/lib/notice-order.ts'

const n = (id: string, pinned: boolean, ms?: number) => ({
  id,
  pinned,
  createdAt: ms === undefined ? undefined : { toMillis: () => ms },
})

describe('sortNotices', () => {
  it('puts pinned first, then newest first', () => {
    const out = sortNotices([n('old', false, 1), n('new', false, 3), n('pin-old', true, 2), n('pin-new', true, 5)])
    assert.deepEqual(out.map((x) => x.id), ['pin-new', 'pin-old', 'new', 'old'])
  })
  it('treats a missing time (just created, not yet synced) as oldest', () => {
    const out = sortNotices([n('pending', false), n('done', false, 10)])
    assert.deepEqual(out.map((x) => x.id), ['done', 'pending'])
  })
  it('does not change the input', () => {
    const input = [n('a', false, 1), n('b', true, 2)]
    sortNotices(input)
    assert.equal(input[0].id, 'a')
  })
})
