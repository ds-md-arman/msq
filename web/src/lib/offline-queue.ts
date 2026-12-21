export type QueueSyncStatus = 'pending' | 'failed'

export interface QueuedPayment {
  id: string
  receiptId: string
  familyId: string
  houseId: string
  areaId: string
  contributionTypeId: string
  period: string
  amount: number
  paymentMethod: 'cash' | 'bkash' | 'nagad' | 'rocket' | 'bank'
  collectorId: string
  collectorName?: string
  collectedAt: string
  reference?: string
  note?: string
  syncStatus: QueueSyncStatus
  error?: string
  createdAt: string
  updatedAt: string
}

const PREFIX = 'msq-payment-queue:'

function storageKey(uid: string): string {
  return `${PREFIX}${uid}`
}

function readAll(uid: string): QueuedPayment[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(storageKey(uid))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed as QueuedPayment[]
  } catch {
    return []
  }
}

function writeAll(uid: string, items: QueuedPayment[]): void {
  try {
    localStorage.setItem(storageKey(uid), JSON.stringify(items))
  } catch {
    // ignore storage failures; online collection can still proceed
  }
}

export function listQueuedPayments(uid: string): QueuedPayment[] {
  return readAll(uid).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function getQueuedPayment(
  uid: string,
  id: string,
): QueuedPayment | undefined {
  return readAll(uid).find((item) => item.id === id)
}

export function upsertQueuedPayment(uid: string, payment: QueuedPayment): void {
  const items = readAll(uid)
  const index = items.findIndex((item) => item.id === payment.id)
  if (index >= 0) {
    items[index] = payment
  } else {
    items.push(payment)
  }
  writeAll(uid, items)
}

export function removeQueuedPayment(uid: string, id: string): void {
  writeAll(
    uid,
    readAll(uid).filter((item) => item.id !== id),
  )
}

export function markQueuedPaymentFailed(
  uid: string,
  id: string,
  error: string,
): void {
  const items = readAll(uid)
  const index = items.findIndex((item) => item.id === id)
  if (index < 0) return
  items[index] = {
    ...items[index],
    syncStatus: 'failed',
    error,
    updatedAt: new Date().toISOString(),
  }
  writeAll(uid, items)
}

export function markQueuedPaymentPending(uid: string, id: string): void {
  const items = readAll(uid)
  const index = items.findIndex((item) => item.id === id)
  if (index < 0) return
  items[index] = {
    ...items[index],
    syncStatus: 'pending',
    error: undefined,
    updatedAt: new Date().toISOString(),
  }
  writeAll(uid, items)
}

export function countPendingQueuedPayments(uid: string): number {
  return readAll(uid).filter((item) => item.syncStatus === 'pending').length
}
