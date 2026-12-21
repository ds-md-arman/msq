import {
  addDoc,
  collection,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { roundCurrency } from '../lib/dues'
import type { ContributionType, ContributionTypeInput } from '../types/entities'

const contributionTypesRef = collection(db, 'contributionTypes')

function toContributionType(
  id: string,
  data: Record<string, unknown>,
): ContributionType {
  return { id, ...(data as Omit<ContributionType, 'id'>) }
}

function sortByName(types: ContributionType[]): ContributionType[] {
  return [...types].sort((a, b) => a.name.localeCompare(b.name))
}

export async function listContributionTypes(): Promise<ContributionType[]> {
  const snapshot = await getDocs(contributionTypesRef)
  return sortByName(
    snapshot.docs.map((item) => toContributionType(item.id, item.data())),
  )
}

export async function createContributionType(
  input: ContributionTypeInput,
): Promise<string> {
  const ref = await addDoc(contributionTypesRef, {
    name: input.name,
    defaultAmount: roundCurrency(input.defaultAmount),
    frequency: 'monthly',
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateContributionType(
  id: string,
  input: ContributionTypeInput,
): Promise<void> {
  await updateDoc(doc(db, 'contributionTypes', id), {
    name: input.name,
    defaultAmount: roundCurrency(input.defaultAmount),
    updatedAt: serverTimestamp(),
  })
}

export async function setContributionTypeActive(
  id: string,
  active: boolean,
): Promise<void> {
  await updateDoc(doc(db, 'contributionTypes', id), {
    active,
    updatedAt: serverTimestamp(),
  })
}
