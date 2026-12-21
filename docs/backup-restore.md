# Backup and restore

Regular exports are required before production use (Spark/free tier has no
managed backup). Exports are admin-only and contain financial data—store them
securely.

## Export (recommended weekly and before major changes)

1. Sign in as admin and open **Reports**.
2. Choose the needed filters (or leave default for full view).
3. Click **Export CSV** for the current tab (collections/arrears/finance).
4. Click **Export backup (JSON)** to download the full JSON snapshot
   (`payments`, `dues`, `financialEntries` as currently filtered/exported).
5. Keep copies in at least two secure locations (e.g. encrypted drive + cloud).

For a full Firestore export (all collections), use Firebase Console /
`gcloud firestore export` when available; this is preferred for disaster
recovery.

## Restore procedure (test before real data)

1. Create a test Firebase project (or emulator) and deploy rules/indexes.
2. Import the JSON backup into the matching collections, preserving document
   IDs (especially payment/due IDs: `${familyId}_${contributionTypeId}_${period}`).
3. Verify counts and totals in Reports/Dashboard match the source export.
4. Spot-check: a collected month cannot be collected again; corrections appear
   in Financial records; receipts print.
5. Only after a successful test restore, rely on this procedure for production.

## Notes

- Payments are immutable; corrections are reversal/adjustment entries.
- Never restore into production without a fresh backup first.
- Do not commit backups to git.
