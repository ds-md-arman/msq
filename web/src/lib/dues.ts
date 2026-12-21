import type { Due, DueStatus } from '../types/entities'

export const DUE_PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/
export const YEAR_PATTERN = /^\d{4}$/

export function isValidPeriod(value: string): boolean {
  return DUE_PERIOD_PATTERN.test(value)
}

export function isValidYear(value: string): boolean {
  return YEAR_PATTERN.test(value)
}

export function dueId(
  familyId: string,
  contributionTypeId: string,
  period: string,
): string {
  return `${familyId}_${contributionTypeId}_${period}`
}

export function dueStatus(
  expectedAmount: number,
  paidAmount: number,
): DueStatus {
  if (paidAmount <= 0) return 'unpaid'
  if (paidAmount >= expectedAmount) return 'paid'
  return 'partial'
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export interface DueTotals {
  expected: number
  paid: number
  outstanding: number
}

export function sumDues(
  dues: Pick<Due, 'expectedAmount' | 'paidAmount' | 'balance'>[],
): DueTotals {
  return dues.reduce(
    (totals, due) => ({
      expected: roundCurrency(totals.expected + due.expectedAmount),
      paid: roundCurrency(totals.paid + due.paidAmount),
      outstanding: roundCurrency(totals.outstanding + due.balance),
    }),
    { expected: 0, paid: 0, outstanding: 0 },
  )
}
