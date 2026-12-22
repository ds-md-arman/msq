# Business rules

Confirmed with the project owner on 2026-12-13. These rules govern the
Firestore data model, security rules, and collection workflow.

## Scope

- Single mosque, BDT currency, Bengali and English interfaces.
- Web and Android clients share the same Firebase project.

## Households and families

- An area contains houses. A house belongs to exactly one area.
- A house groups one or more families. A family belongs to exactly one
  house.
- Houses and families both store a denormalized `areaId` so collectors can
  list records with `where('areaId', 'in', assignedAreaIds)`. Moving a house
  to another area also updates its families in a write batch.
- Each family is billed separately. Dues, payments, receipts, and balances
  are tracked per family; house totals are sums of their families.
- Inactive records remain in history and are excluded from new collection
  work.

## Contribution types and dues

- Admins configure `contributionTypes` with `name`, `defaultAmount`,
  `frequency` (`monthly`), and `active`. Deactivating a type stops new
  collections and due generation but keeps existing dues and history.
- Dues can be generated in advance per active family, contribution type, and
  period, or created automatically during a collection.
- Period format is `YYYY-MM`.
- Due document IDs are deterministic:
  `${familyId}_${contributionTypeId}_${period}`. Generation skips dues that
  already exist for the same family, type, and period, so retries are safe.
- Dues store `familyId`, `houseId`, `areaId`, `contributionTypeId`, `period`,
  `expectedAmount`, `paidAmount`, `balance`, and `status`. `houseId` and
  `areaId` are denormalized to support collector area queries and reporting.
- A generated due snapshots `expectedAmount`; later changes to the
  contribution type do not rewrite existing periods. `paidAmount` starts at
  `0`, `balance` equals `expectedAmount`, and `status` starts as `unpaid`.
- Dues do not have to be generated before collection. Recording a collection
  creates the due for the selected family, type, and period when missing, or
  reuses the existing unpaid due.
- Collections are full payments. One payment is allowed per family,
  contribution type, and period. The transaction records the payment and
  creates/updates the due in one Firestore transaction, setting `status` to
  `paid`.
- Rerecording the same family, type, and month is denied even if the client
  retries or two collectors submit at the same time. Payment document IDs are
  deterministic `${familyId}_${contributionTypeId}_${period}`.
- Totals are computed on the transaction or server path; client-side totals
  are display-only. Partial dues may exist from older data, but new
  collections cannot add a second payment to them.

## Payments

- Payment methods: `cash`, `bkash`, `nagad`, `rocket`, `bank`. Non-cash
  methods require a transaction or deposit reference.
- Every payment stores `receiptId`, `familyId`, `houseId`, `areaId`,
  `contributionTypeId`, `period`, `amount`, `paymentMethod`, `collectorId`,
  optional `collectorName`, `collectedAt`, `syncStatus`, optional `reference`,
  and an optional note.
- The payment document ID is the deterministic due ID, so the same month
  cannot be collected twice. The receipt ID is separate and formatted
  `R-YYYYMMDD-XXXXXXXXXXXX`, where the suffix is twelve uppercase hexadecimal
  characters.
- Online records use `syncStatus: 'synced'`. Phase 8 will use `pending` and
  `failed` for the offline queue.
- Payments are immutable. Updates and deletes are denied by rules.
- Collectors may create a due only as a fully paid result of a collection in
  an assigned area, with the type's default amount and a matching
  deterministic ID. Collectors may update only a due's `paidAmount`,
  `balance`, `status`, and `updatedAt`, and only with consistent values.
  Admins manage due generation and other due fields.
- Corrections are recorded as `financialEntries` with type `reversal` or
  `adjustment`, preserving the audit trail.
- Phase 8 offline payments will reuse the deterministic due ID and
  `syncStatus` so retries cannot create duplicates.

## Access and visibility

| Capability | Admin | Collector |
| --- | --- | --- |
| Manage areas, houses, families | yes | no |
| Manage contribution types, generate or delete dues, settings | yes | no |
| Create a fully paid due during collection | any area | assigned areas only |
| Update due balances after payment | any area | assigned areas only |
| Create users and change roles | console only | no |
| Read houses, families, dues | all areas | assigned areas |
| Create payments | any area | own ID, assigned areas only |
| Update or delete payments | no | no |
| Read collection history | all areas | assigned areas and own payments |
| Financial entries and reports | yes | no |
| Read audit logs | yes | no |

- Users need an `active` profile with `role` set to `admin` or `collector`.
  Users without a profile see the access-pending screen.
- Collector list queries must filter by assigned area, for example
  `where('areaId', 'in', assignedAreaIds)` on houses, families, dues, and
  payments (dues also filter by `period`; payments order by `collectedAt`
  descending). Unconstrained list queries are denied by Firestore rules.

## Receipts and reports

- Receipt IDs are unique per payment and shown in collection history and
  success notices. The payment document ID remains the deterministic due ID so
  duplicate monthly collections are impossible. The receipt PDF layout is
  Phase 9 work.
- Reports are admin-only and cover collections, arrears, income, expenses,
  and filters by period, area, collector, category, and payment method.
- Backups use JSON/CSV exports; restore steps are tested before real data.

## Open follow-ups

- Receipt PDF layout, printing, and reprint flow (Phase 9).
- Contribution frequency options beyond monthly (future).
- Exact report layouts and export columns (Phase 10).
