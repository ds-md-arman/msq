import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { chunk, uniqueStrings } from '../lib/chunk'
import type { House, HouseInput } from '../types/entities'

const housesRef = collection(db, 'houses')
const familiesRef = collection(db, 'families')

function toHouse(id: string, data: Record<string, unknown>): House {
  return { id, ...(data as Omit<House, 'id'>) }
}

function sortByCode(houses: House[]): House[] {
  return [...houses].sort((a, b) => a.houseCode.localeCompare(b.houseCode))
}

export async function listHouses(areaIds?: string[]): Promise<House[]> {
  if (areaIds === undefined) {
    const snapshot = await getDocs(housesRef)
    return sortByCode(
      snapshot.docs.map((item) => toHouse(item.id, item.data())),
    )
  }

  const ids = uniqueStrings(areaIds)
  if (ids.length === 0) return []

  const snapshots = await Promise.all(
    chunk(ids, 10).map((group) =>
      getDocs(query(housesRef, where('areaId', 'in', group))),
    ),
  )

  const byId = new Map<string, House>()
  snapshots.forEach((snapshot) => {
    snapshot.forEach((item) => byId.set(item.id, toHouse(item.id, item.data())))
  })
  return sortByCode([...byId.values()])
}

export async function createHouse(input: HouseInput): Promise<string> {
  const ref = await addDoc(housesRef, {
    houseCode: input.houseCode,
    areaId: input.areaId,
    address: input.address,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateHouse(
  id: string,
  input: HouseInput,
  previousAreaId: string,
): Promise<void> {
  const houseRef = doc(db, 'houses', id)

  if (input.areaId === previousAreaId) {
    await updateDoc(houseRef, {
      houseCode: input.houseCode,
      areaId: input.areaId,
      address: input.address,
      updatedAt: serverTimestamp(),
    })
    return
  }

  const familiesSnapshot = await getDocs(
    query(familiesRef, where('houseId', '==', id)),
  )
  const batch = writeBatch(db)
  batch.update(houseRef, {
    houseCode: input.houseCode,
    areaId: input.areaId,
    address: input.address,
    updatedAt: serverTimestamp(),
  })
  familiesSnapshot.forEach((family) => {
    batch.update(family.ref, {
      areaId: input.areaId,
      updatedAt: serverTimestamp(),
    })
  })
  await batch.commit()
}

export async function setHouseActive(
  id: string,
  active: boolean,
): Promise<void> {
  await updateDoc(doc(db, 'houses', id), {
    active,
    updatedAt: serverTimestamp(),
  })
}
