import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { CollectorUser } from '../types/entities'
import type { Role } from '../types/roles'

const usersRef = collection(db, 'users')

function toUser(id: string, data: Record<string, unknown>): CollectorUser {
  return { uid: id, ...(data as Omit<CollectorUser, 'uid'>) }
}

export async function listUsers(): Promise<CollectorUser[]> {
  const snapshot = await getDocs(usersRef)
  return snapshot.docs
    .map((item) => toUser(item.id, item.data()))
    .sort((a, b) => (a.displayName || a.email).localeCompare(b.displayName || b.email))
}

export async function listCollectors(): Promise<CollectorUser[]> {
  return (await listUsers()).filter((user) => user.role === 'collector')
}

export interface AreaAssignmentUpdate {
  uid: string
  assignedAreaIds: string[]
}

export async function saveAreaAssignments(
  updates: AreaAssignmentUpdate[],
): Promise<void> {
  if (updates.length === 0) return
  const batch = writeBatch(db)
  updates.forEach(({ uid, assignedAreaIds }) => {
    batch.update(doc(db, 'users', uid), { assignedAreaIds })
  })
  await batch.commit()
}

export interface UserProfileInput {
  uid: string
  displayName: string
  email: string
  role: Role
  assignedAreaIds: string[]
  active: boolean
}

export async function createUserProfile(input: UserProfileInput): Promise<void> {
  await setDoc(doc(db, 'users', input.uid), {
    displayName: input.displayName,
    email: input.email,
    role: input.role,
    assignedAreaIds: input.role === 'admin' ? [] : input.assignedAreaIds,
    active: input.active,
    createdAt: serverTimestamp(),
  })
}

export async function updateUserProfile(
  uid: string,
  input: Omit<UserProfileInput, 'uid'>,
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    displayName: input.displayName,
    email: input.email,
    role: input.role,
    assignedAreaIds: input.role === 'admin' ? [] : input.assignedAreaIds,
    active: input.active,
  })
}

export async function setUserActive(uid: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { active })
}

export async function replaceUserProfileUid(oldUid: string, newUid: string): Promise<void> {
  if (oldUid === newUid) return
  const oldRef = doc(db, 'users', oldUid)
  const snapshot = await getDoc(oldRef)
  if (!snapshot.exists()) throw new Error('User profile not found')

  const batch = writeBatch(db)
  batch.set(doc(db, 'users', newUid), snapshot.data())
  batch.delete(oldRef)
  await batch.commit()
}
