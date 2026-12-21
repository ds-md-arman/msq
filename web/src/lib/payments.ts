import { dueStatus, roundCurrency } from './dues.ts'
import type { DueStatus, PaymentMethod } from '../types/entities'

export type PaymentAllocationError =
  | 'invalidAmount'
  | 'alreadyPaid'
  | 'amountExceedsBalance'

export type PaymentAllocationResult =
  | {
      ok: true
      paidAmount: number
      balance: number
      status: DueStatus
    }
  | { ok: false; error: PaymentAllocationError }

export function paymentMethodRequiresReference(
  method: PaymentMethod,
): boolean {
  return method !== 'cash'
}

export function formatReceiptId(date: Date, suffix: string): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `R-${year}${month}${day}-${suffix.toUpperCase()}`
}

function randomSuffix(length: number): string {
  const chars = 'abcdef0123456789'
  const c = globalThis.crypto
  if (c?.getRandomValues) {
    const bytes = new Uint8Array(length)
    c.getRandomValues(bytes)
    return Array.from(bytes, (b) => chars[b % chars.length]).join('')
  }
  let out = ''
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export function generateReceiptId(date: Date = new Date()): string {
  const c = globalThis.crypto as Crypto & { randomUUID?: () => string }
  const suffix =
    typeof c?.randomUUID === 'function'
      ? c.randomUUID().replace(/-/g, '').slice(0, 12)
      : randomSuffix(12)
  return formatReceiptId(date, suffix)
}

export function allocatePayment(
  expectedAmount: number,
  paidAmount: number,
  balance: number,
  rawAmount: number,
): PaymentAllocationResult {
  const amount = roundCurrency(rawAmount)
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'invalidAmount' }
  }
  if (balance <= 0) {
    return { ok: false, error: 'alreadyPaid' }
  }
  if (amount > balance) {
    return { ok: false, error: 'amountExceedsBalance' }
  }

  const nextPaidAmount = roundCurrency(paidAmount + amount)
  return {
    ok: true,
    paidAmount: nextPaidAmount,
    balance: roundCurrency(balance - amount),
    status: dueStatus(expectedAmount, nextPaidAmount),
  }
}
