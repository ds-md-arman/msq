import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { FinancialEntry, FinancialEntryInput } from '../types/entities'

const entriesRef = collection(db, 'financialEntries')

function toEntry(id: string, data: Record<string, unknown>): FinancialEntry {
  return { id, ...(data as Omit<FinancialEntry, 'id'>) }
}

export async function listFinancialEntries(limitCount = 50): Promise<FinancialEntry[]> {
  const snapshot = await getDocs(
    query(entriesRef, orderBy('date', 'desc'), limit(limitCount)),
  )
  return snapshot.docs.map((item) => toEntry(item.id, item.data()))
}

export async function createFinancialEntry(
  input: FinancialEntryInput,
  actor: { uid: string; name: string },
): Promise<string> {
  if (input.type === 'reversal' || input.type === 'adjustment') {
    if (!input.referenceId || !input.note) {
      throw new Error('correction requires reference and note')
    }
    return createCorrection({
      type: input.type,
      amount: input.amount,
      date: input.date,
      category: input.category,
      referenceId: input.referenceId,
      note: input.note,
      actor,
    })
  }
  const ref = await addDoc(entriesRef, {
    type: input.type,
    category: input.category,
    amount: input.amount,
    date: Timestamp.fromDate(input.date),
    recordedBy: actor.uid,
    recordedByName: actor.name || undefined,
    referenceId: input.referenceId || undefined,
    note: input.note || undefined,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function createCorrection(input: {
  type: 'reversal' | 'adjustment'
  amount: number
  date: Date
  category: string
  referenceId: string
  note: string
  actor: { uid: string; name: string }
}): Promise<string> {
  const entryRef = doc(entriesRef)
  const auditRef = doc(collection(db, 'auditLogs'))
  await runTransaction(db, async (tx) => {
    tx.set(entryRef, {
      type: input.type,
      category: input.category,
      amount: input.amount,
      date: Timestamp.fromDate(input.date),
      recordedBy: input.actor.uid,
      recordedByName: input.actor.name || undefined,
      referenceId: input.referenceId,
      note: input.note,
      createdAt: serverTimestamp(),
    })
    tx.set(auditRef, {
      actorId: input.actor.uid,
      action: input.type === 'reversal' ? 'payment_reversal' : 'payment_adjustment',
      targetType: 'payment',
      targetId: input.referenceId,
      createdAt: serverTimestamp(),
      summary: `${input.type}:${input.referenceId}:${input.amount}`,
    })
  })
  return entryRef.id
}
