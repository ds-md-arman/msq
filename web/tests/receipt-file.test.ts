import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { receiptFileName, stripDataUriPrefix } from '../src/lib/receipt-file.ts'

describe('receiptFileName', () => {
  it('uses the receipt number and a pdf extension', () => {
    assert.equal(receiptFileName('R-1001'), 'receipt-R-1001.pdf')
  })
  it('removes characters that are unsafe in file names', () => {
    assert.equal(receiptFileName('R/10 01:x'), 'receipt-R-10-01-x.pdf')
  })
  it('falls back when the receipt number is empty', () => {
    assert.equal(receiptFileName('  '), 'receipt.pdf')
  })
})

describe('stripDataUriPrefix', () => {
  it('returns only the base64 part', () => {
    assert.equal(stripDataUriPrefix('data:application/pdf;base64,QUJD'), 'QUJD')
  })
  it('leaves plain base64 unchanged', () => {
    assert.equal(stripDataUriPrefix('QUJD'), 'QUJD')
  })
})
