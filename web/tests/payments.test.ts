import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  allocatePayment,
  formatReceiptId,
  generateReceiptId,
  paymentMethodRequiresReference,
} from '../src/lib/payments.ts'
import {
  getQueuedPayment,
  listQueuedPayments,
  markQueuedPaymentFailed,
  removeQueuedPayment,
  upsertQueuedPayment,
} from '../src/lib/offline-queue.ts'

describe('payment helpers', () => {
  it('allocates partial and full payments', () => {
    assert.deepEqual(allocatePayment(100, 0, 100, 40), {
      ok: true,
      paidAmount: 40,
      balance: 60,
      status: 'partial',
    })
    assert.deepEqual(allocatePayment(100, 40, 60, 60), {
      ok: true,
      paidAmount: 100,
      balance: 0,
      status: 'paid',
    })
  })

  it('rejects invalid and overpayments', () => {
    assert.deepEqual(allocatePayment(100, 0, 100, 0), {
      ok: false,
      error: 'invalidAmount',
    })
    assert.deepEqual(allocatePayment(100, 100, 0, 10), {
      ok: false,
      error: 'alreadyPaid',
    })
    assert.deepEqual(allocatePayment(100, 40, 60, 61), {
      ok: false,
      error: 'amountExceedsBalance',
    })
  })

  it('builds readable receipt ids', () => {
    assert.equal(
      formatReceiptId(new Date(2026, 11, 14), 'ab12cd34ef56'),
      'R-20261214-AB12CD34EF56',
    )
    assert.match(
      generateReceiptId(new Date(2026, 11, 14)),
      /^R-20261214-[A-F0-9]{12}$/,
    )
  })

  it('requires references for non-cash methods', () => {
    assert.equal(paymentMethodRequiresReference('cash'), false)
    assert.equal(paymentMethodRequiresReference('bkash'), true)
    assert.equal(paymentMethodRequiresReference('bank'), true)
  })
})

describe('offline queue', () => {
  it('stores, fails, and removes queued payments', () => {
    const store = new Map<string, string>()
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v) },
      },
      configurable: true,
    })
    const uid = 'u1'
    const item = {
      id: 'fam_type_2026-12',
      receiptId: 'R-20261214-ABCDEF123456',
      familyId: 'fam',
      houseId: 'house',
      areaId: 'area',
      contributionTypeId: 'type',
      period: '2026-12',
      amount: 100,
      paymentMethod: 'cash' as const,
      collectorId: uid,
      collectedAt: '2026-12-14T00:00:00.000Z',
      syncStatus: 'pending' as const,
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:00:00.000Z',
    }
    upsertQueuedPayment(uid, item)
    assert.equal(listQueuedPayments(uid).length, 1)
    markQueuedPaymentFailed(uid, item.id, 'unavailable')
    assert.equal(getQueuedPayment(uid, item.id)?.syncStatus, 'failed')
    removeQueuedPayment(uid, item.id)
    assert.equal(listQueuedPayments(uid).length, 0)
  })
})
