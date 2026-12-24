import {
  addDoc,
  collection,
  doc,
  getDocs,
  increment,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { DonationInput, Fund, FundInput } from '../types/entities'

const fundsRef = collection(db, 'funds')

function toFund(id: string, data: Record<string, unknown>): Fund {
  return { id, ...(data as Omit<Fund, 'id'>) }
}

/** Open funds first, then newest first. */
export async function listFunds(): Promise<Fund[]> {
  const snapshot = await getDocs(query(fundsRef, orderBy('createdAt', 'desc')))
  return snapshot.docs
    .map((item) => toFund(item.id, item.data()))
    .sort((a, b) => Number(b.active) - Number(a.active))
}

export async function createFund(input: FundInput, actor: { uid: string }): Promise<string> {
  const ref = await addDoc(fundsRef, {
    name: input.name,
    goal: input.goal,
    raised: 0,
    active: true,
    createdBy: actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateFund(id: string, input: FundInput): Promise<void> {
  await updateDoc(doc(db, 'funds', id), {
    name: input.name,
    goal: input.goal,
    updatedAt: serverTimestamp(),
  })
}

export async function setFundActive(id: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, 'funds', id), { active, updatedAt: serverTimestamp() })
}

/**
 * Saves a donation as an income entry in the accounts.
 * For a special fund the fund total goes up in the same write, so the two never disagree.
 */
export async function recordDonation(
  input: DonationInput,
  actor: { uid: string; name: string },
  boxCategory: string,
): Promise<string> {
  const entryRef = doc(collection(db, 'financialEntries'))
  const batch = writeBatch(db)
  batch.set(entryRef, {
    type: 'income',
    category: input.fundId ? input.fundName : boxCategory,
    amount: input.amount,
    date: Timestamp.fromDate(input.date),
    recordedBy: actor.uid,
    recordedByName: actor.name || undefined,
    note: input.note || undefined,
    fundId: input.fundId || undefined,
    donorName: input.donorName || undefined,
    createdAt: serverTimestamp(),
  })
  if (input.fundId) {
    batch.update(doc(db, 'funds', input.fundId), {
      raised: increment(input.amount),
      updatedAt: serverTimestamp(),
    })
  }
  await batch.commit()
  return entryRef.id
}
