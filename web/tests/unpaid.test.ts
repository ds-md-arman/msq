import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { groupUnpaidByFamily, normalizePhone, telLink, whatsappLink } from '../src/lib/unpaid.ts'

const due = (familyId: string, balance: number, houseId = 'h1', areaId = 'a1') => ({
  familyId, houseId, areaId, balance,
})

describe('groupUnpaidByFamily', () => {
  it('sums balances per family and skips paid dues', () => {
    const rows = groupUnpaidByFamily([due('f1', 300), due('f1', 200), due('f2', 0), due('f3', 50)])
    assert.deepEqual(rows.map((r) => [r.familyId, r.owed, r.dueCount]), [['f1', 500, 2], ['f3', 50, 1]])
  })
  it('sorts by amount owed, highest first', () => {
    const rows = groupUnpaidByFamily([due('a', 10), due('b', 90), due('c', 40)])
    assert.deepEqual(rows.map((r) => r.familyId), ['b', 'c', 'a'])
  })
  it('returns nothing when everything is paid', () => {
    assert.deepEqual(groupUnpaidByFamily([due('f1', 0)]), [])
  })
})

describe('normalizePhone', () => {
  it('turns a local Bangladesh number into international form', () => {
    assert.equal(normalizePhone('01712-345678'), '8801712345678')
  })
  it('accepts +880 and 880 forms', () => {
    assert.equal(normalizePhone('+880 1712 345678'), '8801712345678')
    assert.equal(normalizePhone('8801712345678'), '8801712345678')
  })
  it('rejects empty or too short values', () => {
    assert.equal(normalizePhone(''), null)
    assert.equal(normalizePhone('12345'), null)
    assert.equal(normalizePhone(undefined), null)
  })
})

describe('contact links', () => {
  it('builds a whatsapp link with encoded text', () => {
    assert.equal(whatsappLink('01712345678', 'hi there'), 'https://wa.me/8801712345678?text=hi%20there')
  })
  it('builds a tel link', () => {
    assert.equal(telLink('01712345678'), 'tel:+8801712345678')
  })
  it('returns null without a usable number', () => {
    assert.equal(whatsappLink('abc', 'x'), null)
    assert.equal(telLink(undefined), null)
  })
})
