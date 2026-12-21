import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'

const rules = readFileSync(
  fileURLToPath(new URL('../../firebase/firestore.rules', import.meta.url)),
  'utf8',
)

const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080'
const [host, portString] = emulatorHost.split(':')
const projectId = process.env.GCLOUD_PROJECT ?? 'demo-mosque-collection'
const base = Timestamp.fromDate(new Date('2026-12-01T00:00:00Z'))

const validPayment = {
  receiptId: 'R-NEW',
  familyId: 'familyA',
  houseId: 'houseA',
  areaId: 'areaA',
  contributionTypeId: 'monthly',
  period: '2026-12',
  amount: 100,
  paymentMethod: 'cash',
  collectorId: 'collectorA',
  collectedAt: base,
  syncStatus: 'pending',
}

let testEnv

function as(uid) {
  return testEnv
    .authenticatedContext(uid, { email: `${uid}@example.com` })
    .firestore()
}

async function seed() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await Promise.all([
      setDoc(doc(db, 'users', 'admin'), {
        displayName: 'Admin',
        email: 'admin@example.com',
        role: 'admin',
        assignedAreaIds: [],
        active: true,
        createdAt: base,
      }),
      setDoc(doc(db, 'users', 'collectorA'), {
        displayName: 'Collector A',
        email: 'collectorA@example.com',
        role: 'collector',
        assignedAreaIds: ['areaA'],
        active: true,
        createdAt: base,
      }),
      setDoc(doc(db, 'users', 'collectorB'), {
        displayName: 'Collector B',
        email: 'collectorB@example.com',
        role: 'collector',
        assignedAreaIds: ['areaB'],
        active: true,
        createdAt: base,
      }),
      setDoc(doc(db, 'users', 'inactive'), {
        displayName: 'Inactive',
        email: 'inactive@example.com',
        role: 'collector',
        assignedAreaIds: ['areaA'],
        active: false,
        createdAt: base,
      }),
      setDoc(doc(db, 'areas', 'areaA'), { name: 'Area A', active: true }),
      setDoc(doc(db, 'areas', 'areaB'), { name: 'Area B', active: true }),
      setDoc(doc(db, 'houses', 'houseA'), {
        houseCode: 'H-A',
        areaId: 'areaA',
        familyIds: ['familyA'],
        active: true,
      }),
      setDoc(doc(db, 'houses', 'houseB'), {
        houseCode: 'H-B',
        areaId: 'areaB',
        familyIds: ['familyB'],
        active: true,
      }),
      setDoc(doc(db, 'families', 'familyA'), {
        houseId: 'houseA',
        areaId: 'areaA',
        familyName: 'Family A',
        active: true,
      }),
      setDoc(doc(db, 'families', 'familyB'), {
        houseId: 'houseB',
        areaId: 'areaB',
        familyName: 'Family B',
        active: true,
      }),
      setDoc(doc(db, 'contributionTypes', 'monthly'), {
        name: 'Monthly',
        defaultAmount: 100,
        frequency: 'monthly',
        active: true,
      }),
      setDoc(doc(db, 'dues', 'familyA_monthly_2026-12'), {
        familyId: 'familyA',
        houseId: 'houseA',
        areaId: 'areaA',
        contributionTypeId: 'monthly',
        period: '2026-12',
        expectedAmount: 100,
        paidAmount: 0,
        balance: 100,
        status: 'unpaid',
      }),
      setDoc(doc(db, 'dues', 'familyB_monthly_2026-12'), {
        familyId: 'familyB',
        houseId: 'houseB',
        areaId: 'areaB',
        contributionTypeId: 'monthly',
        period: '2026-12',
        expectedAmount: 100,
        paidAmount: 0,
        balance: 100,
        status: 'unpaid',
      }),
      setDoc(doc(db, 'payments', 'payA'), { ...validPayment, syncStatus: 'synced' }),
      setDoc(doc(db, 'payments', 'payB'), {
        ...validPayment,
        receiptId: 'R-B',
        familyId: 'familyB',
        houseId: 'houseB',
        areaId: 'areaB',
        collectorId: 'collectorB',
        syncStatus: 'synced',
      }),
      setDoc(doc(db, 'mosqueSettings', 'main'), {
        mosqueName: 'Test Mosque',
        currency: 'BDT',
        defaultLanguage: 'bn',
        updatedAt: base,
      }),
      setDoc(doc(db, 'financialEntries', 'entry1'), {
        type: 'income',
        category: 'donation',
        amount: 500,
        date: base,
        recordedBy: 'admin',
      }),
      setDoc(doc(db, 'auditLogs', 'log1'), {
        actorId: 'admin',
        action: 'seed',
        targetType: 'system',
        targetId: 'seed',
        createdAt: base,
        summary: 'Seed log',
      }),
    ])
  })
}

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: { rules, host, port: Number(portString) },
  })
})

after(async () => {
  await testEnv?.cleanup()
})

beforeEach(async () => {
  await testEnv.clearFirestore()
  await seed()
})

describe('unauthenticated access', () => {
  it('cannot read or write protected data', async () => {
    const db = testEnv.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, 'areas', 'areaA')))
    await assertFails(getDoc(doc(db, 'houses', 'houseA')))
    await assertFails(getDoc(doc(db, 'mosqueSettings', 'main')))
    await assertFails(setDoc(doc(db, 'areas', 'newArea'), { name: 'X', active: true }))
  })
})

describe('signed-in user without a profile', () => {
  it('can read its own missing profile but no protected data', async () => {
    const db = as('ghost')
    await assertSucceeds(getDoc(doc(db, 'users', 'ghost')))
    await assertFails(getDoc(doc(db, 'users', 'collectorA')))
    await assertFails(getDoc(doc(db, 'areas', 'areaA')))
  })
})

describe('inactive user', () => {
  it('can read its own profile but is denied protected data', async () => {
    const db = as('inactive')
    await assertSucceeds(getDoc(doc(db, 'users', 'inactive')))
    await assertFails(getDoc(doc(db, 'areas', 'areaA')))
    await assertFails(getDoc(doc(db, 'mosqueSettings', 'main')))
  })
})

describe('collector area isolation', () => {
  it('reads only assigned-area records', async () => {
    const db = as('collectorA')
    await assertSucceeds(getDoc(doc(db, 'areas', 'areaA')))
    await assertFails(getDoc(doc(db, 'areas', 'areaB')))
    await assertSucceeds(getDoc(doc(db, 'houses', 'houseA')))
    await assertFails(getDoc(doc(db, 'houses', 'houseB')))
    await assertSucceeds(getDoc(doc(db, 'families', 'familyA')))
    await assertFails(getDoc(doc(db, 'families', 'familyB')))
    await assertSucceeds(getDoc(doc(db, 'dues', 'familyA_monthly_2026-12')))
    await assertFails(getDoc(doc(db, 'dues', 'familyB_monthly_2026-12')))
    await assertSucceeds(getDoc(doc(db, 'payments', 'payA')))
    await assertFails(getDoc(doc(db, 'payments', 'payB')))
    await assertSucceeds(getDoc(doc(db, 'contributionTypes', 'monthly')))
    await assertSucceeds(getDoc(doc(db, 'users', 'collectorA')))
    await assertFails(getDoc(doc(db, 'users', 'collectorB')))
  })

  it('cannot manage admin-only data', async () => {
    const db = as('collectorA')
    await assertFails(setDoc(doc(db, 'areas', 'newArea'), { name: 'X', active: true }))
    await assertFails(updateDoc(doc(db, 'areas', 'areaA'), { name: 'Renamed' }))
    await assertFails(
      setDoc(doc(db, 'houses', 'newHouse'), {
        houseCode: 'H-N',
        areaId: 'areaA',
        familyIds: [],
        active: true,
      }),
    )
    await assertFails(
      setDoc(doc(db, 'families', 'newFamily'), {
        houseId: 'houseA',
        familyName: 'New',
        active: true,
      }),
    )
    await assertFails(
      setDoc(doc(db, 'dues', 'newDue'), {
        familyId: 'familyA',
        houseId: 'houseA',
        areaId: 'areaA',
        contributionTypeId: 'monthly',
        period: '2027-01',
        expectedAmount: 100,
        paidAmount: 0,
        balance: 100,
        status: 'unpaid',
      }),
    )
    await assertFails(
      setDoc(doc(db, 'contributionTypes', 'newType'), {
        name: 'New',
        defaultAmount: 50,
        frequency: 'monthly',
        active: true,
      }),
    )
    await assertFails(updateDoc(doc(db, 'users', 'collectorA'), { role: 'admin' }))
    await assertFails(
      setDoc(doc(db, 'mosqueSettings', 'main'), { mosqueName: 'Changed' }),
    )
    await assertFails(
      setDoc(doc(db, 'financialEntries', 'entry2'), {
        type: 'expense',
        category: 'utilities',
        amount: 50,
        date: base,
        recordedBy: 'collectorA',
      }),
    )
  })

  it('can write audit logs but cannot read them', async () => {
    const db = as('collectorA')
    await assertSucceeds(
      setDoc(doc(db, 'auditLogs', 'logNew'), {
        actorId: 'collectorA',
        action: 'payment.create',
        targetType: 'payment',
        targetId: 'payX',
        createdAt: base,
        summary: 'Recorded payment',
      }),
    )
    await assertFails(getDoc(doc(db, 'auditLogs', 'log1')))
  })

  it('can list only queries constrained to assigned areas', async () => {
    const db = as('collectorA')
    await assertSucceeds(
      getDocs(query(collection(db, 'houses'), where('areaId', 'in', ['areaA']))),
    )
    await assertFails(getDocs(collection(db, 'houses')))
    await assertSucceeds(
      getDocs(
        query(collection(db, 'families'), where('areaId', 'in', ['areaA'])),
      ),
    )
    await assertFails(getDocs(collection(db, 'families')))
    await assertSucceeds(
      getDocs(
        query(
          collection(db, 'dues'),
          where('areaId', 'in', ['areaA']),
          where('period', '==', '2026-12'),
        ),
      ),
    )
    await assertFails(getDocs(collection(db, 'dues')))
  })
})

describe('collector payment creation', () => {
  it('creates a valid payment in an assigned area', async () => {
    await assertSucceeds(
      setDoc(
        doc(as('collectorA'), 'payments', 'familyA_monthly_2026-12'),
        validPayment,
      ),
    )
  })

  it('records a payment and due update in one transaction', async () => {
    const db = as('collectorA')
    await assertSucceeds(
      runTransaction(db, async (transaction) => {
        transaction.set(
          doc(db, 'payments', 'familyA_monthly_2026-12'),
          {
            ...validPayment,
            receiptId: 'R-TX',
            amount: 100,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        )
        transaction.update(doc(db, 'dues', 'familyA_monthly_2026-12'), {
          paidAmount: 100,
          balance: 0,
          status: 'paid',
          updatedAt: serverTimestamp(),
        })
      }),
    )
  })

  it('rejects cross-area, spoofed, and invalid payments', async () => {
    const db = as('collectorA')
    await assertFails(
      setDoc(doc(db, 'payments', 'familyB_monthly_2026-12'), {
        ...validPayment,
        areaId: 'areaB',
        familyId: 'familyB',
        houseId: 'houseB',
      }),
    )
    await assertFails(
      setDoc(doc(db, 'payments', 'familyB_monthly_2026-12'), {
        ...validPayment,
        familyId: 'familyB',
        houseId: 'houseB',
      }),
    )
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        collectorId: 'collectorB',
      }),
    )
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        amount: 0,
      }),
    )
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        amount: -5,
      }),
    )
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        amount: '100',
      }),
    )
    const missingReceipt = { ...validPayment }
    delete missingReceipt.receiptId
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), missingReceipt),
    )
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        amount: 150,
      }),
    )
  })

  it('validates payment method, sync state, and references', async () => {
    const db = as('collectorA')
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        paymentMethod: 'cheque',
      }),
    )
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        syncStatus: 'queued',
      }),
    )
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        collectedAt: '2026-12-01',
      }),
    )
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        paymentMethod: 'bkash',
      }),
    )
    await assertSucceeds(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-12'), {
        ...validPayment,
        paymentMethod: 'bkash',
        reference: 'TRX123',
      }),
    )
  })

  it('requires deterministic payment IDs for collectors', async () => {
    const db = as('collectorA')
    await assertFails(
      setDoc(doc(db, 'payments', 'randomPaymentId'), validPayment),
    )
  })

  it('rejects a duplicate collection for a paid month', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(
        doc(context.firestore(), 'dues', 'familyA_monthly_2026-11'),
        {
          familyId: 'familyA',
          houseId: 'houseA',
          areaId: 'areaA',
          contributionTypeId: 'monthly',
          period: '2026-11',
          expectedAmount: 100,
          paidAmount: 100,
          balance: 0,
          status: 'paid',
        },
      )
    })

    const db = as('collectorA')
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2026-11'), {
        ...validPayment,
        period: '2026-11',
      }),
    )
  })

  it('records a collection for a month without a pre-generated due', async () => {
    const db = as('collectorA')
    await assertSucceeds(
      runTransaction(db, async (transaction) => {
        transaction.set(doc(db, 'dues', 'familyA_monthly_2027-01'), {
          familyId: 'familyA',
          houseId: 'houseA',
          areaId: 'areaA',
          contributionTypeId: 'monthly',
          period: '2027-01',
          expectedAmount: 100,
          paidAmount: 100,
          balance: 0,
          status: 'paid',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
        transaction.set(doc(db, 'payments', 'familyA_monthly_2027-01'), {
          ...validPayment,
          receiptId: 'R-NEW-2027',
          period: '2027-01',
        })
      }),
    )
  })

  it('rejects a new-due collection with a non-default amount', async () => {
    const db = as('collectorA')
    await assertFails(
      setDoc(doc(db, 'payments', 'familyA_monthly_2027-02'), {
        ...validPayment,
        period: '2027-02',
        amount: 150,
      }),
    )
  })

  it('cannot update or delete payments', async () => {
    const db = as('collectorA')
    await assertFails(updateDoc(doc(db, 'payments', 'payA'), { amount: 1 }))
    await assertFails(deleteDoc(doc(db, 'payments', 'payA')))
  })
})

describe('collector due creation', () => {
  it('creates a fully paid due for an assigned area', async () => {
    const db = as('collectorA')
    await assertSucceeds(
      setDoc(doc(db, 'dues', 'familyA_monthly_2027-03'), {
        familyId: 'familyA',
        houseId: 'houseA',
        areaId: 'areaA',
        contributionTypeId: 'monthly',
        period: '2027-03',
        expectedAmount: 100,
        paidAmount: 100,
        balance: 0,
        status: 'paid',
        createdAt: base,
        updatedAt: base,
      }),
    )
  })

  it('rejects invalid, unpaid, and cross-area due creates', async () => {
    const db = as('collectorA')
    await assertFails(
      setDoc(doc(db, 'dues', 'familyA_monthly_2027-04'), {
        familyId: 'familyA',
        houseId: 'houseA',
        areaId: 'areaA',
        contributionTypeId: 'monthly',
        period: '2027-04',
        expectedAmount: 100,
        paidAmount: 0,
        balance: 100,
        status: 'unpaid',
        createdAt: base,
        updatedAt: base,
      }),
    )
    await assertFails(
      setDoc(doc(db, 'dues', 'familyA_monthly_2027-05'), {
        familyId: 'familyA',
        houseId: 'houseA',
        areaId: 'areaA',
        contributionTypeId: 'monthly',
        period: '2027-05',
        expectedAmount: 150,
        paidAmount: 150,
        balance: 0,
        status: 'paid',
        createdAt: base,
        updatedAt: base,
      }),
    )
    await assertFails(
      setDoc(doc(db, 'dues', 'wrongDueId'), {
        familyId: 'familyA',
        houseId: 'houseA',
        areaId: 'areaA',
        contributionTypeId: 'monthly',
        period: '2027-06',
        expectedAmount: 100,
        paidAmount: 100,
        balance: 0,
        status: 'paid',
        createdAt: base,
        updatedAt: base,
      }),
    )
    await assertFails(
      setDoc(doc(db, 'dues', 'familyB_monthly_2027-07'), {
        familyId: 'familyB',
        houseId: 'houseB',
        areaId: 'areaB',
        contributionTypeId: 'monthly',
        period: '2027-07',
        expectedAmount: 100,
        paidAmount: 100,
        balance: 0,
        status: 'paid',
        createdAt: base,
        updatedAt: base,
      }),
    )
  })
})

describe('collector due updates', () => {
  it('updates balances for a partial payment', async () => {
    const db = as('collectorA')
    await assertSucceeds(
      updateDoc(doc(db, 'dues', 'familyA_monthly_2026-12'), {
        paidAmount: 40,
        balance: 60,
        status: 'partial',
        updatedAt: base,
      }),
    )
  })

  it('updates balances for a full payment', async () => {
    const db = as('collectorA')
    await assertSucceeds(
      updateDoc(doc(db, 'dues', 'familyA_monthly_2026-12'), {
        paidAmount: 100,
        balance: 0,
        status: 'paid',
        updatedAt: base,
      }),
    )
  })

  it('rejects spoofed, inconsistent, and cross-area updates', async () => {
    const db = as('collectorA')
    await assertFails(
      updateDoc(doc(db, 'dues', 'familyA_monthly_2026-12'), {
        paidAmount: 40,
        balance: 60,
        status: 'partial',
        expectedAmount: 200,
        updatedAt: base,
      }),
    )
    await assertFails(
      updateDoc(doc(db, 'dues', 'familyA_monthly_2026-12'), {
        paidAmount: 60,
        balance: 60,
        status: 'partial',
        updatedAt: base,
      }),
    )
    await assertFails(
      updateDoc(doc(db, 'dues', 'familyA_monthly_2026-12'), {
        paidAmount: 40,
        balance: 60,
        status: 'paid',
        updatedAt: base,
      }),
    )
    await assertFails(
      updateDoc(doc(db, 'dues', 'familyB_monthly_2026-12'), {
        paidAmount: 40,
        balance: 60,
        status: 'partial',
        updatedAt: base,
      }),
    )
    await assertFails(
      updateDoc(doc(db, 'dues', 'familyA_monthly_2026-12'), {
        paidAmount: 40,
        balance: 60,
        status: 'partial',
      }),
    )
    await assertFails(deleteDoc(doc(db, 'dues', 'familyA_monthly_2026-12')))
  })
})

describe('admin access', () => {
  it('reads and manages all records', async () => {
    const db = as('admin')
    await assertSucceeds(getDoc(doc(db, 'areas', 'areaB')))
    await assertSucceeds(getDoc(doc(db, 'houses', 'houseB')))
    await assertSucceeds(getDoc(doc(db, 'families', 'familyB')))
    await assertSucceeds(getDoc(doc(db, 'dues', 'familyB_monthly_2026-12')))
    await assertSucceeds(getDoc(doc(db, 'payments', 'payB')))
    await assertSucceeds(getDoc(doc(db, 'users', 'collectorB')))
    await assertSucceeds(
      updateDoc(doc(db, 'dues', 'familyB_monthly_2026-12'), {
        expectedAmount: 125,
        paidAmount: 0,
        balance: 125,
        status: 'unpaid',
        updatedAt: base,
      }),
    )
    const adminPayment = {
      ...validPayment,
      receiptId: 'R-admin',
      familyId: 'familyB',
      houseId: 'houseB',
      areaId: 'areaB',
      collectorId: 'admin',
      amount: 125,
      syncStatus: 'synced',
    }
    await assertSucceeds(
      setDoc(doc(db, 'payments', 'familyB_monthly_2026-12'), adminPayment),
    )
    await assertFails(setDoc(doc(db, 'payments', 'randomPayment'), adminPayment))
    await assertSucceeds(getDocs(collection(db, 'houses')))
    await assertSucceeds(
      setDoc(doc(db, 'areas', 'newArea'), { name: 'New', active: true }),
    )
    await assertSucceeds(
      updateDoc(doc(db, 'users', 'collectorB'), { active: false }),
    )
    await assertSucceeds(
      setDoc(doc(db, 'financialEntries', 'entry2'), {
        type: 'expense',
        category: 'utilities',
        amount: 50,
        date: base,
        recordedBy: 'admin',
      }),
    )
    await assertSucceeds(
      setDoc(doc(db, 'auditLogs', 'logNew'), {
        actorId: 'admin',
        action: 'area.create',
        targetType: 'area',
        targetId: 'newArea',
        createdAt: base,
        summary: 'Created area',
      }),
    )
    await assertSucceeds(getDoc(doc(db, 'auditLogs', 'log1')))
  })

  it('cannot mutate or delete payments and audit logs', async () => {
    const db = as('admin')
    await assertFails(updateDoc(doc(db, 'payments', 'payA'), { amount: 1 }))
    await assertFails(deleteDoc(doc(db, 'payments', 'payA')))
    await assertFails(updateDoc(doc(db, 'auditLogs', 'log1'), { summary: 'x' }))
    await assertFails(deleteDoc(doc(db, 'auditLogs', 'log1')))
  })
})
