import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { Area, AreaInput } from '../types/entities'

const areasRef = collection(db, 'areas')

function toArea(id: string, data: Record<string, unknown>): Area {
  return { id, ...(data as Omit<Area, 'id'>) }
}

export async function listAreas(): Promise<Area[]> {
  const snapshot = await getDocs(areasRef)
  return snapshot.docs
    .map((item) => toArea(item.id, item.data()))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function getAreasByIds(ids: string[]): Promise<Area[]> {
  if (ids.length === 0) return []
  const snapshots = await Promise.all(
    ids.map((id) => getDoc(doc(db, 'areas', id))),
  )
  return snapshots
    .filter((snapshot) => snapshot.exists())
    .map((snapshot) => toArea(snapshot.id, snapshot.data()))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function createArea(input: AreaInput): Promise<string> {
  const ref = await addDoc(areasRef, {
    name: input.name,
    description: input.description,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateArea(id: string, input: AreaInput): Promise<void> {
  await updateDoc(doc(db, 'areas', id), {
    name: input.name,
    description: input.description,
    updatedAt: serverTimestamp(),
  })
}

export async function setAreaActive(id: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, 'areas', id), {
    active,
    updatedAt: serverTimestamp(),
  })
}
