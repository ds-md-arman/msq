import type { Timestamp } from 'firebase/firestore'
import type { AsrMadhab, CalcMethodKey, JamatTimes } from '../lib/prayer-times'
import type { Role } from './roles'

export interface Area {
  id: string
  name: string
  description?: string
  active: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface House {
  id: string
  houseCode: string
  areaId: string
  address?: string
  active: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface Family {
  id: string
  houseId: string
  areaId: string
  familyName: string
  contactNumber?: string
  active: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface CollectorUser {
  uid: string
  displayName: string
  email: string
  role: Role
  assignedAreaIds: string[]
  active: boolean
  createdAt?: Timestamp
}

export type ContributionFrequency = 'monthly'

export type DueStatus = 'unpaid' | 'partial' | 'paid'

export interface ContributionType {
  id: string
  name: string
  defaultAmount: number
  frequency: ContributionFrequency
  active: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface ContributionTypeInput {
  name: string
  defaultAmount: number
}

export interface Due {
  id: string
  familyId: string
  houseId: string
  areaId: string
  contributionTypeId: string
  period: string
  expectedAmount: number
  paidAmount: number
  balance: number
  status: DueStatus
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export const PAYMENT_METHODS = [
  'cash',
  'bkash',
  'nagad',
  'rocket',
  'bank',
] as const

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export type SyncStatus = 'pending' | 'synced' | 'failed'

export interface Payment {
  id: string
  receiptId: string
  familyId: string
  houseId: string
  areaId: string
  contributionTypeId: string
  period: string
  amount: number
  paymentMethod: PaymentMethod
  collectorId: string
  collectorName?: string
  collectedAt: Timestamp
  syncStatus: SyncStatus
  reference?: string
  note?: string
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export const FINANCIAL_ENTRY_TYPES = [
  'income',
  'expense',
  'reversal',
  'adjustment',
] as const

export type FinancialEntryType = (typeof FINANCIAL_ENTRY_TYPES)[number]

export interface FinancialEntry {
  id: string
  type: FinancialEntryType
  category: string
  amount: number
  date: Timestamp
  recordedBy: string
  recordedByName?: string
  referenceId?: string
  note?: string
  fundId?: string
  donorName?: string
  createdAt?: Timestamp
}

export interface Fund {
  id: string
  name: string
  /** 0 means no target. */
  goal: number
  raised: number
  active: boolean
  createdBy: string
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface FundInput {
  name: string
  goal: number
}

export interface DonationInput {
  /** Empty string means the general Jumu'ah box, not a special fund. */
  fundId: string
  fundName: string
  amount: number
  date: Date
  donorName: string
  note: string
}

export interface FinancialEntryInput {
  type: FinancialEntryType
  category: string
  amount: number
  date: Date
  referenceId?: string
  note?: string
}

export interface AreaInput {
  name: string
  description: string
}

export interface HouseInput {
  houseCode: string
  areaId: string
  address: string
}

export interface FamilyInput {
  houseId: string
  areaId: string
  familyName: string
  contactNumber: string
}

export type AppLanguage = 'en' | 'bn'

export interface MosqueSettings {
  mosqueName: string
  address: string
  contactNumber: string
  currency: 'BDT'
  defaultLanguage: AppLanguage
  city?: string
  latitude?: number
  longitude?: number
  calcMethod?: CalcMethodKey
  asrMadhab?: AsrMadhab
  jamat?: JamatTimes
  updatedAt?: Timestamp
}

export interface MosqueSettingsInput {
  mosqueName: string
  address: string
  contactNumber: string
  currency: 'BDT'
  defaultLanguage: AppLanguage
  city: string
  latitude: number
  longitude: number
  calcMethod: CalcMethodKey
  asrMadhab: AsrMadhab
  jamat: JamatTimes
}

export interface Notice {
  id: string
  title: string
  body: string
  pinned: boolean
  createdBy: string
  createdByName?: string
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface NoticeInput {
  title: string
  body: string
  pinned: boolean
}
