import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { sortNotices } from '../lib/notice-order'
import type { Notice, NoticeInput } from '../types/entities'

const noticesRef = collection(db, 'notices')

function toNotice(id: string, data: Record<string, unknown>): Notice {
  return { id, ...(data as Omit<Notice, 'id'>) }
}

export async function listNotices(limitCount = 50): Promise<Notice[]> {
  const snapshot = await getDocs(
    query(noticesRef, orderBy('createdAt', 'desc'), limit(limitCount)),
  )
  return sortNotices(snapshot.docs.map((item) => toNotice(item.id, item.data())))
}

export async function createNotice(
  input: NoticeInput,
  actor: { uid: string; name: string },
): Promise<string> {
  const ref = await addDoc(noticesRef, {
    title: input.title,
    body: input.body,
    pinned: input.pinned,
    createdBy: actor.uid,
    createdByName: actor.name,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateNotice(id: string, input: NoticeInput): Promise<void> {
  await updateDoc(doc(db, 'notices', id), {
    title: input.title,
    body: input.body,
    pinned: input.pinned,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteNotice(id: string): Promise<void> {
  await deleteDoc(doc(db, 'notices', id))
}
