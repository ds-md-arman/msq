# Mosque Collection

Mosque collection and financial management app. Initial scope is a single
mosque, with Bengali and English support, delivered as a responsive web app
and an Android app.

The full plan lives in [`mosque_collection_full_project_plan.md`](./mosque_collection_full_project_plan.md).
Development proceeds phase by phase; do not skip security or backup steps.

## Status

Phases 1–9 are implemented in the web app (scaffold, Firebase, UI/auth/roles,
households, dues/arrears, collections, offline queue/sync, receipts, and
financial records/corrections). Phase 10 (dashboard/reports/exports) is in progress.

## Documentation

- [Business rules](./docs/business-rules.md)
- [Admin and user setup](./docs/admin-setup.md)
- [Full project plan](./mosque_collection_full_project_plan.md)

## Repository structure

```text
mosque-collection/
├── web/                 # React + Vite + TypeScript
├── mobile/              # Flutter + Dart
├── firebase/            # Firestore rules and indexes
├── docs/                # Requirements, design and setup notes
├── .gitignore
├── netlify.toml
└── README.md
```

## Stack

- **Web:** React, TypeScript, Vite, Firebase Web SDK, Tailwind, React Router
- **Mobile:** Flutter, Dart, Firebase Core/Auth, Cloud Firestore
- **Backend:** Firebase Authentication + Cloud Firestore (Spark/free tier)
- **Hosting:** Netlify Free (web)
- **Receipts:** Generated locally as PDFs (no paid PDF service)

## Prerequisites

- Node.js and npm (web)
- Flutter SDK (mobile) — installed at `D:\Development\flutter`
- Android SDK for Android builds
- Java 21+ for the local Firestore emulator
- A Firebase project (added in Phase 2)

## Run the web app

```powershell
npm install --prefix web
npm run dev --prefix web
```

Production build:

```powershell
npm run build --prefix web
```

## Testing

Lint and production build:

```powershell
npm run lint --prefix web
npm run build --prefix web
```

Due and payment calculation unit tests:

```powershell
npm run test:unit --prefix web
```

Firestore Security Rules tests run against the local emulator:

```powershell
firebase emulators:exec --only firestore "npm --prefix web run test:rules"
```

The emulator listens on port `8090`; see [`firebase.json`](./firebase.json).

## Run the mobile app

```powershell
& "D:\Development\flutter\bin\flutter.bat" pub get --directory mobile
& "D:\Development\flutter\bin\flutter.bat" run --directory mobile
```

Static analysis:

```powershell
& "D:\Development\flutter\bin\flutter.bat" analyze --directory mobile
```

## Deployment

The web app deploys to Netlify using [`netlify.toml`](./netlify.toml)
(`base = "web"`). Client-side routes fall back to `index.html` via
`web/public/_redirects`.

## Security notes

- Never commit secrets, Firebase Admin service-account credentials, or `.env` files.
- Firebase web config is not a secret; access is enforced by Authentication and Firestore Security Rules.
- Never leave Firestore in Test Mode or with open rules in production.
- Payment corrections use reversal/adjustment records, not edits/deletes.
- Keep regular JSON/CSV backups and test the restore procedure.
