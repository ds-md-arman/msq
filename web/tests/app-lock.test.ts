import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkPin, createPinRecord, isValidPin, shouldLock } from '../src/lib/app-lock.ts'

describe('isValidPin', () => {
  it('accepts 4 to 6 digits', () => {
    assert.equal(isValidPin('1234'), true)
    assert.equal(isValidPin('123456'), true)
  })
  it('rejects short, long and non-digit values', () => {
    assert.equal(isValidPin('123'), false)
    assert.equal(isValidPin('1234567'), false)
    assert.equal(isValidPin('12a4'), false)
    assert.equal(isValidPin(''), false)
  })
})

describe('shouldLock', () => {
  it('never locks when the app was not hidden', () => {
    assert.equal(shouldLock(null, 1_000_000), false)
  })
  it('locks only after the timeout has passed', () => {
    assert.equal(shouldLock(0, 59_999, 60_000), false)
    assert.equal(shouldLock(0, 60_000, 60_000), true)
  })
})

describe('pin records', () => {
  it('verifies the right pin and rejects a wrong one', async () => {
    const record = await createPinRecord('4821')
    assert.equal(await checkPin('4821', record), true)
    assert.equal(await checkPin('4822', record), false)
  })
  it('does not store the pin and salts each record', async () => {
    const a = await createPinRecord('4821')
    const b = await createPinRecord('4821')
    assert.notEqual(a.salt, b.salt)
    assert.notEqual(a.hash, b.hash)
    assert.equal(JSON.stringify(a).includes('4821'), false)
  })
})
