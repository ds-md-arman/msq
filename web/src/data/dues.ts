import {
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../lib/firebase'
import { chunk, uniqueStrings } from '../lib/chunk'
import { dueId, roundCurrency } from '../lib/dues'
import type { ContributionType, Due, Family } from '../types/entities'

const duesRef = collection(db, 'dues')

function toDue(id: string, data: Record<string, unknown>): Due {
  return { id, ...(data as Omit<Due, 'id'>) }
}

function sortDues(dues: Due[]): Due[] {
  return [...dues].sort((a, b) => {
    const period = a.period.localeCompare(b.period)
    if (period !== 0) return period
    return a.familyId.localeCompare(b.familyId)
  })
}

export interface ListDuesParams {
  period?: string
  year?: string
  areaIds?: string[]
}

export async function listDues(params: ListDuesParams): Promise<Due[]> {
  if (params.areaIds === undefined) {
    const constraints =
      params.year !== undefined
        ? [
            where('period', '>=', `${params.year}-01`),
            where('period', '<=', `${params.year}-12`),
          ]
        : [where('period', '==', params.period)]
    const snapshot = await getDocs(query(duesRef, ...constraints))
    return sortDues(snapshot.docs.map((item) => toDue(item.id, item.data())))
  }

  const ids = uniqueStrings(params.areaIds)
  if (ids.length === 0) return []

  const snapshots = await Promise.all(
    chunk(ids, 10).map((group) => {
      const constraints =
        params.year !== undefined
          ? [
              where('areaId', 'in', group),
              where('period', '>=', `${params.year}-01`),
              where('period', '<=', `${params.year}-12`),
            ]
          : [
              where('areaId', 'in', group),
              where('period', '==', params.period),
            ]
      return getDocs(query(duesRef, ...constraints))
    }),
  )

  const byId = new Map<string, Due>()
  snapshots.forEach((snapshot) => {
    snapshot.forEach((item) => byId.set(item.id, toDue(item.id, item.data())))
  })
  return sortDues([...byId.values()])
}

export interface GenerateDuesParams {
  families: Family[]
  contributionType: ContributionType
  period: string
}

export interface GenerateDuesResult {
  created: number
  skipped: number
}

export async function generateDues({
  families,
  contributionType,
  period,
}: GenerateDuesParams): Promise<GenerateDuesResult> {
  const activeFamilies = new Map(
    families.filter((family) => family.active).map((family) => [family.id, family]),
  )

  if (activeFamilies.size === 0) {
    return { created: 0, skipped: 0 }
  }

  const existingSnapshot = await getDocs(
    query(
      duesRef,
      where('contributionTypeId', '==', contributionType.id),
      where('period', '==', period),
    ),
  )
  const existingFamilyIds = new Set(
    existingSnapshot.docs.map((item) => item.data().familyId as string),
  )
  const missing = [...activeFamilies.values()].filter(
    (family) => !existingFamilyIds.has(family.id),
  )

  const expectedAmount = roundCurrency(contributionType.defaultAmount)
  let created = 0

  for (const group of chunk(missing, 400)) {
    const batch = writeBatch(db)
    group.forEach((family) => {
      batch.set(doc(duesRef, dueId(family.id, contributionType.id, period)), {
        familyId: family.id,
        houseId: family.houseId,
        areaId: family.areaId,
        contributionTypeId: contributionType.id,
        period,
        expectedAmount,
        paidAmount: 0,
        balance: expectedAmount,
        status: 'unpaid',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    })
    await batch.commit()
    created += group.length
  }

  return {
    created,
    skipped: activeFamilies.size - missing.length,
  }
}
