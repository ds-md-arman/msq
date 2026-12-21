import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  type QueryConstraint,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { chunk, uniqueStrings } from '../lib/chunk'
import { dueId as buildDueId, roundCurrency } from '../lib/dues'
import { allocatePayment, generateReceiptId } from '../lib/payments'
import type { QueuedPayment } from '../lib/offline-queue'
import {
  getQueuedPayment,
  listQueuedPayments,
  markQueuedPaymentFailed,
  markQueuedPaymentPending,
  removeQueuedPayment,
  upsertQueuedPayment,
} from '../lib/offline-queue'
import type {
  ContributionType,
  Due,
  DueStatus,
  Payment,
  PaymentMethod,
} from '../types/entities'

const paymentsRef = collection(db, 'payments')

function toPayment(id: string, data: Record<string, unknown>): Payment {
  return { id, ...(data as Omit<Payment, 'id'>) }
}

function sortPayments(payments: Payment[]): Payment[] {
  return [...payments].sort(
    (a, b) => b.collectedAt.toMillis() - a.collectedAt.toMillis(),
  )
}

export interface ListPaymentsParams {
  areaIds?: string[]
  limitCount?: number | null
}

export async function listPayments(
  params: ListPaymentsParams = {},
): Promise<Payment[]> {
  const limitCount = params.limitCount === undefined ? 25 : (params.limitCount ?? undefined)

  if (params.areaIds === undefined) {
    const constraints: QueryConstraint[] = [orderBy('collectedAt', 'desc')]
    if (limitCount) constraints.push(limit(limitCount))
    const snapshot = await getDocs(query(paymentsRef, ...constraints))
    return sortPayments(
      snapshot.docs.map((item) => toPayment(item.id, item.data())),
    )
  }

  const ids = uniqueStrings(params.areaIds)
  if (ids.length === 0) return []

  const snapshots = await Promise.all(
    chunk(ids, 10).map((group) => {
      const constraints: QueryConstraint[] = [where('areaId', 'in', group), orderBy('collectedAt', 'desc')]
      if (limitCount) constraints.push(limit(limitCount))
      return getDocs(query(paymentsRef, ...constraints))
    }),
  )

  const byId = new Map<string, Payment>()
  snapshots.forEach((snapshot) => {
    snapshot.forEach((item) =>
      byId.set(item.id, toPayment(item.id, item.data())),
    )
  })
  const all = sortPayments([...byId.values()])
  return limitCount ? all.slice(0, limitCount) : all
}

export type PaymentErrorCode =
  | 'dueNotFound'
  | 'alreadyPaid'
  | 'amountExceedsBalance'
  | 'invalidAmount'
  | 'typeNotFound'
  | 'inactiveType'

export class PaymentError extends Error {
  code: PaymentErrorCode

  constructor(code: PaymentErrorCode) {
    super(code)
    this.name = 'PaymentError'
    this.code = code
  }
}

export interface RecordCollectionParams {
  familyId: string
  houseId: string
  areaId: string
  contributionTypeId: string
  period: string
  paymentMethod: PaymentMethod
  collectedAt: Date
  reference?: string
  note?: string
  collector: {
    uid: string
    name: string
  }
}

export interface RecordCollectionResult {
  receiptId: string
  amount: number
  balance: number
  status: DueStatus
  syncStatus: 'synced' | 'pending'
}

interface CollectionPayload {
  id: string
  receiptId: string
  familyId: string
  houseId: string
  areaId: string
  contributionTypeId: string
  period: string
  paymentMethod: PaymentMethod
  collectedAt: Date
  reference?: string
  note?: string
  collector: { uid: string; name: string }
}

function isOfflineError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  if (error && typeof error === 'object' && 'code' in error) {
    return (error as { code?: string }).code === 'unavailable'
  }
  return false
}

function toQueuedPayment(
  payload: CollectionPayload,
  syncStatus: 'pending' | 'failed',
  error?: string,
): QueuedPayment {
  const now = new Date().toISOString()
  return {
    id: payload.id,
    receiptId: payload.receiptId,
    familyId: payload.familyId,
    houseId: payload.houseId,
    areaId: payload.areaId,
    contributionTypeId: payload.contributionTypeId,
    period: payload.period,
    amount: 0,
    paymentMethod: payload.paymentMethod,
    collectorId: payload.collector.uid,
    collectorName: payload.collector.name || undefined,
    collectedAt: payload.collectedAt.toISOString(),
    reference: payload.reference,
    note: payload.note,
    syncStatus,
    error,
    createdAt: now,
    updatedAt: now,
  }
}

async function commitCollection(
  payload: CollectionPayload,
): Promise<RecordCollectionResult> {
  const dueRef = doc(db, 'dues', payload.id)
  const paymentRef = doc(paymentsRef, payload.id)

  return runTransaction(db, async (transaction) => {
    const existingPayment = await transaction.get(paymentRef)
    if (existingPayment.exists()) {
      const existing = existingPayment.data() as Payment
      return {
        receiptId: existing.receiptId,
        amount: existing.amount,
        balance: 0,
        status: 'paid',
        syncStatus: 'synced',
      }
    }

    const dueSnapshot = await transaction.get(dueRef)
    let due: Omit<Due, 'id'>
    const dueExists = dueSnapshot.exists()

    if (dueExists) {
      due = dueSnapshot.data() as Omit<Due, 'id'>
      if (due.paidAmount > 0 || due.balance <= 0) {
        throw new PaymentError('alreadyPaid')
      }
      if (
        due.familyId !== payload.familyId ||
        due.houseId !== payload.houseId ||
        due.areaId !== payload.areaId ||
        due.contributionTypeId !== payload.contributionTypeId ||
        due.period !== payload.period
      ) {
        throw new PaymentError('dueNotFound')
      }
    } else {
      const typeSnapshot = await transaction.get(
        doc(db, 'contributionTypes', payload.contributionTypeId),
      )
      if (!typeSnapshot.exists()) {
        throw new PaymentError('typeNotFound')
      }
      const type = typeSnapshot.data() as ContributionType
      if (!type.active) {
        throw new PaymentError('inactiveType')
      }
      const expectedAmount = roundCurrency(type.defaultAmount)
      if (!Number.isFinite(expectedAmount) || expectedAmount <= 0) {
        throw new PaymentError('invalidAmount')
      }
      due = {
        familyId: payload.familyId,
        houseId: payload.houseId,
        areaId: payload.areaId,
        contributionTypeId: payload.contributionTypeId,
        period: payload.period,
        expectedAmount,
        paidAmount: 0,
        balance: expectedAmount,
        status: 'unpaid',
      }
    }

    const allocation = allocatePayment(
      due.expectedAmount,
      due.paidAmount,
      due.balance,
      due.balance,
    )
    if (!allocation.ok) {
      throw new PaymentError(allocation.error)
    }

    const amount = roundCurrency(allocation.paidAmount - due.paidAmount)
    const payment: Record<string, unknown> = {
      receiptId: payload.receiptId,
      familyId: due.familyId,
      houseId: due.houseId,
      areaId: due.areaId,
      contributionTypeId: due.contributionTypeId,
      period: due.period,
      amount,
      paymentMethod: payload.paymentMethod,
      collectorId: payload.collector.uid,
      collectedAt: Timestamp.fromDate(payload.collectedAt),
      syncStatus: 'synced',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    if (payload.collector.name) {
      payment.collectorName = payload.collector.name
    }
    if (payload.reference) {
      payment.reference = payload.reference
    }
    if (payload.note) {
      payment.note = payload.note
    }

    if (dueExists) {
      transaction.update(dueRef, {
        paidAmount: allocation.paidAmount,
        balance: allocation.balance,
        status: allocation.status,
        updatedAt: serverTimestamp(),
      })
    } else {
      transaction.set(dueRef, {
        ...due,
        paidAmount: allocation.paidAmount,
        balance: allocation.balance,
        status: allocation.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    }
    transaction.set(paymentRef, payment)

    return {
      receiptId: payload.receiptId,
      amount,
      balance: allocation.balance,
      status: allocation.status,
      syncStatus: 'synced',
    }
  })
}

export async function recordCollection(
  params: RecordCollectionParams,
): Promise<RecordCollectionResult> {
  const id = buildDueId(
    params.familyId,
    params.contributionTypeId,
    params.period,
  )
  const payload: CollectionPayload = {
    id,
    receiptId: generateReceiptId(),
    familyId: params.familyId,
    houseId: params.houseId,
    areaId: params.areaId,
    contributionTypeId: params.contributionTypeId,
    period: params.period,
    paymentMethod: params.paymentMethod,
    collectedAt: params.collectedAt,
    reference: params.reference?.trim() || undefined,
    note: params.note?.trim() || undefined,
    collector: params.collector,
  }

  try {
    const existingQueued = getQueuedPayment(params.collector.uid, id)
    if (existingQueued) {
      return {
        receiptId: existingQueued.receiptId,
        amount: 0,
        balance: 0,
        status: 'paid',
        syncStatus: 'pending',
      }
    }
  } catch {
    // ignore local queue read errors
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    upsertQueuedPayment(params.collector.uid, toQueuedPayment(payload, 'pending'))
    return {
      receiptId: payload.receiptId,
      amount: 0,
      balance: 0,
      status: 'paid',
      syncStatus: 'pending',
    }
  }

  try {
    return await commitCollection(payload)
  } catch (error) {
    if (error instanceof PaymentError) throw error
    if (isOfflineError(error)) {
      try {
        upsertQueuedPayment(params.collector.uid, toQueuedPayment(payload, 'pending'))
        return {
          receiptId: payload.receiptId,
          amount: 0,
          balance: 0,
          status: 'paid',
          syncStatus: 'pending',
        }
      } catch {
        // storage unavailable; fall through to surface original error
      }
    }
    throw error
  }
}

export async function syncQueuedCollection(
  uid: string,
  id: string,
): Promise<'synced' | 'already-paid'> {
  const item = getQueuedPayment(uid, id)
  if (!item) return 'synced'
  markQueuedPaymentPending(uid, id)
  try {
    await commitCollection({
      id: item.id,
      receiptId: item.receiptId,
      familyId: item.familyId,
      houseId: item.houseId,
      areaId: item.areaId,
      contributionTypeId: item.contributionTypeId,
      period: item.period,
      paymentMethod: item.paymentMethod,
      collectedAt: new Date(item.collectedAt),
      reference: item.reference,
      note: item.note,
      collector: { uid: item.collectorId, name: item.collectorName ?? '' },
    })
    removeQueuedPayment(uid, id)
    return 'synced'
  } catch (error) {
    if (error instanceof PaymentError && error.code === 'alreadyPaid') {
      removeQueuedPayment(uid, id)
      return 'already-paid'
    }
    const message =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: string }).code)
        : 'sync-failed'
    markQueuedPaymentFailed(uid, id, message)
    throw error
  }
}

export async function syncAllQueuedCollections(uid: string): Promise<{
  synced: number
  failed: number
}> {
  const items = listQueuedPayments(uid)
  let synced = 0
  let failed = 0
  for (const item of items) {
    try {
      await syncQueuedCollection(uid, item.id)
      synced += 1
    } catch {
      failed += 1
    }
  }
  return { synced, failed }
}

export function getQueuedCollections(uid: string): QueuedPayment[] {
  return listQueuedPayments(uid)
}

export async function isPaymentRecorded(id: string): Promise<boolean> {
  const snapshot = await getDoc(doc(paymentsRef, id))
  return snapshot.exists()
}
