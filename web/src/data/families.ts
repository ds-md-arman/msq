import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { chunk, uniqueStrings } from '../lib/chunk'
import type { Family, FamilyInput } from '../types/entities'

const familiesRef = collection(db, 'families')

function toFamily(id: string, data: Record<string, unknown>): Family {
  return { id, ...(data as Omit<Family, 'id'>) }
}

function sortByName(families: Family[]): Family[] {
  return [...families].sort((a, b) =>
    a.familyName.localeCompare(b.familyName),
  )
}

export interface ListFamiliesParams {
  areaIds?: string[]
  houseId?: string
}

export async function listFamilies(
  params: ListFamiliesParams = {},
): Promise<Family[]> {
  if (params.houseId) {
    const snapshot = await getDocs(
      query(familiesRef, where('houseId', '==', params.houseId)),
    )
    return sortByName(
      snapshot.docs.map((item) => toFamily(item.id, item.data())),
    )
  }

  if (params.areaIds !== undefined) {
    const ids = uniqueStrings(params.areaIds)
    if (ids.length === 0) return []

    const snapshots = await Promise.all(
      chunk(ids, 10).map((group) =>
        getDocs(query(familiesRef, where('areaId', 'in', group))),
      ),
    )

    const byId = new Map<string, Family>()
    snapshots.forEach((snapshot) => {
      snapshot.forEach((item) =>
        byId.set(item.id, toFamily(item.id, item.data())),
      )
    })
    return sortByName([...byId.values()])
  }

  const snapshot = await getDocs(familiesRef)
  return sortByName(
    snapshot.docs.map((item) => toFamily(item.id, item.data())),
  )
}

export async function createFamily(input: FamilyInput): Promise<string> {
  const ref = await addDoc(familiesRef, {
    houseId: input.houseId,
    areaId: input.areaId,
    familyName: input.familyName,
    contactNumber: input.contactNumber,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateFamily(
  id: string,
  input: FamilyInput,
): Promise<void> {
  await updateDoc(doc(db, 'families', id), {
    houseId: input.houseId,
    areaId: input.areaId,
    familyName: input.familyName,
    contactNumber: input.contactNumber,
    updatedAt: serverTimestamp(),
  })
}

export async function setFamilyActive(
  id: string,
  active: boolean,
): Promise<void> {
  await updateDoc(doc(db, 'families', id), {
    active,
    updatedAt: serverTimestamp(),
  })
}
