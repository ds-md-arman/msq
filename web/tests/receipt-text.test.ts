import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildReceiptText, type ReceiptData } from '../src/lib/receipt.ts'

const data: ReceiptData = {
  receiptId: 'R-1001',
  mosqueName: 'Central Mosque',
  familyName: 'Rahman',
  houseLabel: 'H-12',
  areaName: 'North',
  contributionType: 'Monthly',
  period: '2026-12',
  amountLabel: '৳500',
  paymentMethodLabel: 'Cash',
  collectedOn: '22 Dec 2026',
  collectorName: 'Karim',
}
const labels: Record<string, string> = {
  receipt: 'Receipt', receiptNo: 'Receipt no.', family: 'Family', house: 'House', area: 'Area',
  contributionType: 'Type', period: 'Period', paymentMethod: 'Method', collectedOn: 'Date',
  collector: 'Collector', reference: 'Reference', note: 'Note', amountPaid: 'Amount paid', paid: 'Paid',
}

describe('buildReceiptText', () => {
  it('includes the receipt number, family and amount', () => {
    const text = buildReceiptText(data, labels)
    assert.match(text, /Central Mosque/)
    assert.match(text, /Receipt no\.: R-1001/)
    assert.match(text, /Family: Rahman/)
    assert.match(text, /Amount paid: ৳500/)
  })
  it('leaves out empty reference and note lines', () => {
    const text = buildReceiptText(data, labels)
    assert.equal(text.includes('Reference'), false)
    assert.equal(text.includes('Note'), false)
  })
  it('includes the reference when present', () => {
    assert.match(buildReceiptText({ ...data, reference: 'TX99' }, labels), /Reference: TX99/)
  })
})
