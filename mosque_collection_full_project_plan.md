# Mosque Collection App --- Full Project Plan

**Project type:** Mosque collection and financial management
application\
**Initial scope:** One mosque\
**Languages:** Bengali and English\
**Platforms:** Responsive Web App + Android App\
**Backend:** Firebase Authentication + Cloud Firestore\
**Web hosting:** Netlify Free\
**Source control:** GitHub Free\
**Development environment:** Windows PC\
**Project approach:** Monorepo, built step by step

------------------------------------------------------------------------

## 1. Project vision

Build a simple, secure, low-cost application for managing mosque-related
household collections and financial records. Administrators can manage
households, families, collectors, collection schedules, payments,
income, expenses, receipts, arrears, and reports. Collectors can view
their assigned areas, record collections, and synchronize work when they
are back online.

The first release is for one mosque. Avoid multi-mosque complexity
unless it becomes a confirmed future requirement.

## 2. Main goals

-   Replace paper-based collection records with organized digital
    records.
-   Track monthly household contributions and outstanding dues.
-   Allow one house to contain multiple families.
-   Let collectors record payments while visiting assigned households.
-   Support cash, bKash, Nagad, Rocket, and bank deposit as payment
    methods.
-   Provide receipts and useful financial reports.
-   Keep the app usable during temporary internet outages.
-   Support Bengali and English.
-   Keep recurring infrastructure costs at zero where practical, while
    respecting free-plan quotas and limitations.

## 3. Users and roles

### Admin

-   Manage mosque settings and collection categories.
-   Add, edit, and deactivate households and family records.
-   Create and assign collection areas to collectors.
-   Manage collector accounts and access.
-   Review collections, income, expenses, arrears, and reports.
-   Record and review corrections through adjustment/reversal records.
-   Export records for backup and accounting.

### Collector

-   Sign in with an assigned account.
-   View only assigned collection areas and households.
-   See household dues and collection history relevant to their work.
-   Record a payment and issue/show a receipt.
-   Save a collection while offline and synchronize it later.
-   View their own collection activity.

There is no public worshipper account in the initial release.

## 4. Core functional modules

### 4.1 Authentication and access control

-   Email/password sign-in.
-   Admin and Collector roles.
-   Admin account must be provisioned securely; users must not be able
    to promote themselves to Admin.
-   Enforce access in Firestore Security Rules, not only in the user
    interface.
-   Collector access must be limited to assigned areas and the records
    needed for collection.

### 4.2 Mosque and collection settings

-   Mosque name and contact details.
-   Default currency: BDT (৳).
-   Bengali/English language selection.
-   Collection categories and monthly contribution settings.
-   Financial year or reporting-period settings, if required.

### 4.3 Areas, houses, and families

-   Organize households by area/ward/road or another mosque-defined
    structure.
-   Give each house a stable unique ID.
-   A single house may contain multiple families.
-   Store family/contact details only when needed for collection
    operations.
-   Maintain active/inactive status rather than deleting historical
    records.

### 4.4 Monthly dues and arrears

-   Define recurring monthly contributions.
-   Track expected amount, paid amount, and outstanding balance by
    household/family and period.
-   Show current and previous unpaid dues.
-   Support partial payments.
-   Make the calculation rules explicit and consistent.
-   Avoid silently changing old periods when a contribution amount is
    updated.

### 4.5 Collection and payment recording

Supported methods:

-   Cash
-   bKash
-   Nagad
-   Rocket
-   Bank deposit

A collector records the payment when money is received. The collection
record is immediately marked as collected/received by that collector.
Any later bank or mobile-financial-service deposit verification is a
separate workflow and must not be confused with whether the collector
received the money.

Each payment should record, as applicable:

-   Unique payment/receipt ID
-   Household/family
-   Collection period and category
-   Amount and payment method
-   Collector account
-   Collection timestamp
-   Optional transaction reference or note
-   Sync status for offline-created records

### 4.6 Receipts

-   Generate a receipt after a payment is recorded.
-   Use a unique, non-sequential receipt identifier in the first
    release.
-   Generate printable/downloadable PDFs locally on the web or mobile
    device.
-   Include mosque details, receipt ID, payer/household, amount, payment
    method, period, collector, and date.
-   Do not depend on a paid server-side PDF service.

### 4.7 Income and expenses

-   Record non-collection income separately from household
    contributions.
-   Record expenses with category, amount, date, description, and
    recording user.
-   Keep supporting notes or references where useful.
-   Provide date/category summaries and balance calculations.

### 4.8 Reports and dashboard

Initial reports:

-   Today's and this month's collections
-   Collections by area and collector
-   Collections by payment method
-   Household/family payment history
-   Outstanding dues and arrears
-   Income and expenses
-   Period-wise summary and net balance

Provide filters for date range, area, collector, payment method, and
category where relevant.

### 4.9 Offline collection and synchronization

Offline support is important for collectors.

Important technical distinction: **Firestore transactions require an
online connection. They do not run offline.** Therefore, offline
collection must use a durable local pending queue:

1.  Create a payment with a stable unique ID on the device.
2.  Save it locally as `pending_sync`.
3.  Show the collector that it is saved locally but not yet
    synchronized.
4.  When connectivity returns, upload/synchronize it.
5.  Use the stable ID and idempotent write logic to avoid duplicate
    payments if a sync is retried.
6.  Apply any required online transaction/validation during
    synchronization.
7.  Mark it synchronized only after the server confirms the write.
8.  Clearly show failed or conflicting records for review; never
    silently discard them.

The exact local persistence mechanism will be selected during
implementation for each platform.

## 5. Technology stack

### Web

-   React
-   TypeScript
-   Vite
-   Firebase Web SDK
-   Responsive UI for desktop, tablet, and mobile browsers
-   Client-side PDF generation

### Mobile

-   Flutter
-   Dart
-   Firebase Core
-   Firebase Authentication
-   Cloud Firestore
-   Local persistence/queue for offline collection
-   Local PDF generation and printing/sharing

### Backend and hosting

-   Firebase Authentication for email/password sign-in.
-   Cloud Firestore for application data.
-   Netlify Free for the web build.
-   GitHub Free for source control and collaboration.

### Repository structure

``` text
mosque-collection/
├── web/                 # React + Vite + TypeScript
├── mobile/              # Flutter + Dart
├── firebase/            # Firestore rules and indexes
├── docs/                # Requirements, design and setup notes
├── .gitignore
├── netlify.toml
└── README.md
```

The current intended workspace is:

``` text
D:\Development\mosque-collection
```

Flutter SDK is installed at:

``` text
D:\Development\flutter
```

## 6. Zero-cost operating strategy

The target is to operate the first version using free tiers:

  -----------------------------------------------------------------------
  Service                 Initial choice          Notes
  ----------------------- ----------------------- -----------------------
  Web hosting             Netlify Free            Uses a free
                                                  `*.netlify.app` address

  Authentication          Firebase Spark          Email/password; avoid
                                                  SMS phone
                                                  authentication

  Database                Cloud Firestore Spark   Stay within free quotas

  Source control          GitHub Free             Private repository is
                                                  suitable

  PDF receipts            Local generation        No paid PDF server

  Domain                  Netlify subdomain       No paid custom domain
                                                  initially

  Offline queue           Local device storage    Sync when online
  -----------------------------------------------------------------------

### Cost and quota caveats

-   Zero cost cannot be guaranteed under all usage patterns.
-   Firebase Spark has quotas and service limitations. Exceeding quotas
    may cause service interruption or require a plan change.
-   Netlify Free has usage/credit limits that may change over time.
-   App Store and Google Play publication may involve developer fees.
-   Building/releasing iOS apps requires macOS and Xcode; the current
    Windows setup is suitable for web and Android development.
-   Avoid Firebase Cloud Functions in the first release because they
    require a billing-enabled Blaze plan.
-   Do not use Firebase Storage initially; receipts will be generated
    locally.
-   Do not add paid domains, paid APIs, or external paid services
    without reviewing the cost first.
-   Recheck current provider pricing and quotas before production
    launch.

## 7. Data integrity and security rules

Financial records require careful handling.

-   Never leave Firestore in Test Mode or use open database rules in
    production.
-   Apply least-privilege Firestore Security Rules.
-   A Collector must not be able to grant themselves Admin access.
-   Restrict collectors to their assigned areas.
-   Do not directly edit or delete completed payment records as a normal
    correction process.
-   Correct mistakes with reversal/adjustment records that preserve the
    audit trail.
-   Use stable unique IDs for payments and receipts.
-   Make synchronization idempotent so retries cannot create duplicate
    payments.
-   Use Firestore transactions for online operations that require atomic
    updates.
-   Do not assume Firestore transactions work offline.
-   Keep created-at, recorded-by, and relevant audit fields.
-   Back up data regularly using JSON/CSV exports or another documented
    backup process.
-   Never put Firebase Admin service-account credentials in the web app,
    mobile app, or `VITE_` environment variables.
-   Firebase web configuration is not a secret; database access must be
    protected by Authentication and Security Rules.
-   Use production-mode/locked Firestore setup and test rules before
    entering real financial data.

## 8. Development environment status

Reported environment:

-   Windows 10 Pro, 64-bit.
-   Node.js `v24.13.1`.
-   npm `11.8.0`.
-   Git `2.50.1.windows.1`.
-   Flutter `3.50.2` stable at `D:\Development\flutter`.
-   Android SDK `36.1.0`.
-   Chrome available for Flutter Web.
-   Android toolchain passes `flutter doctor`.
-   Visual Studio is not installed. This is not required for the planned
    Web and Android targets; it is needed only for Windows desktop app
    builds.
-   Android Studio is not required if the Android command-line SDK tools
    are installed and configured.

Last reported `flutter doctor` status:

-   Flutter: OK
-   Windows version: OK
-   Android toolchain: OK
-   Chrome: OK
-   Connected devices: OK
-   Visual Studio: missing (not needed for current targets)

## 9. Implementation phases

Work through one phase at a time. Do not attempt the whole project in
one step.

### Phase 1 --- Workspace and project scaffold

-   Create `D:\Development\mosque-collection`.
-   Initialize Git.
-   Create React + TypeScript + Vite app in `web/`.
-   Create Flutter app in `mobile/`.
-   Create `firebase/` and `docs/`.
-   Add root README and `.gitignore`.
-   Confirm both web and mobile starter apps run.

### Phase 2 --- Firebase project setup

-   Create a Firebase project.
-   Register a Web app and Android app.
-   Enable Email/Password Authentication.
-   Create Cloud Firestore in locked/production mode.
-   Configure Firebase for React and Flutter.
-   Add initial Firestore Security Rules and indexes.
-   Keep secrets and credentials out of source control.

### Phase 3 --- Requirements and UI foundation

-   Confirm household, family, area, contribution, and reporting rules.
-   Define Bengali and English labels.
-   Create shared design conventions and responsive navigation.
-   Build sign-in screens and role-based navigation.
-   Add loading, empty, validation, and error states.

### Phase 4 --- Authentication and user roles

-   Implement sign-in/sign-out.
-   Create secure user profile/role records.
-   Implement Admin and Collector access.
-   Test that collectors cannot access admin-only operations or
    unassigned areas.

### Phase 5 --- Household and area management

-   Create area management.
-   Create household records.
-   Support multiple families in one house.
-   Add search, filters, active/inactive status, and assignment to
    collectors.

### Phase 6 --- Monthly contribution and arrears

-   Configure contribution categories and monthly amounts.
-   Generate period dues according to confirmed business rules.
-   Display paid, partial, and outstanding amounts.
-   Test period changes and arrears calculations.

### Phase 7 --- Collection workflow

-   Build collector household list and payment form.
-   Support cash, bKash, Nagad, Rocket, and bank deposit.
-   Record collector, date, period, amount, and reference.
-   Generate unique receipt IDs.
-   Add online validation and atomic updates where required.

### Phase 8 --- Offline queue and sync

-   Implement durable local pending records.
-   Display pending/synced/failed states.
-   Synchronize when online.
-   Prevent duplicate payments on retry.
-   Test app closure, device restart, intermittent network, and repeated
    sync attempts.

### Phase 9 --- Receipts and financial records

-   Generate local PDF receipts.
-   Add other income and expense records.
-   Add correction/reversal/adjustment workflow.
-   Preserve audit history.

### Phase 10 --- Dashboard and reports

-   Build dashboard totals.
-   Add collection, arrears, income, and expense reports.
-   Add date, area, collector, category, and payment-method filters.
-   Add CSV/JSON export and documented backup steps.

### Phase 11 --- Testing and security review

-   Test role permissions and Firestore Rules.
-   Test payment calculations and partial payments.
-   Test duplicate submission and offline synchronization.
-   Test Bengali and English UI.
-   Test responsive layouts on desktop and mobile.
-   Test backups and restore procedures.
-   Do not use real financial data until security and backup checks
    pass.

### Phase 12 --- Deployment and launch

-   Build and deploy the web app to Netlify.
-   Use the free Netlify subdomain initially.
-   Prepare Android APK for internal testing.
-   Test on actual Android devices.
-   Train the admin and collectors.
-   Start with a small pilot before full use.
-   Monitor free-tier usage and keep regular backups.

## 10. Suggested initial Firestore data model

This is a starting point, not a final schema. Refine it after confirming
the mosque's exact collection rules.

``` text
users/{userId}
  displayName
  email
  role                 # admin | collector
  assignedAreaIds[]
  active
  createdAt

mosqueSettings/{documentId}
  mosqueName
  currency             # BDT
  defaultLanguage
  updatedAt

areas/{areaId}
  name
  description
  active

houses/{houseId}
  houseCode
  areaId
  address
  familyIds[]
  active

families/{familyId}
  houseId
  familyName
  contactNumber        # optional
  active

contributionTypes/{typeId}
  name
  defaultAmount
  frequency
  active

dues/{dueId}
  familyId
  contributionTypeId
  period               # e.g. YYYY-MM
  expectedAmount
  paidAmount
  balance
  status

payments/{paymentId}
  receiptId
  familyId
  houseId
  areaId
  contributionTypeId
  period
  amount
  paymentMethod
  collectorId
  collectedAt
  syncStatus
  note

financialEntries/{entryId}
  type                 # income | expense | reversal | adjustment
  category
  amount
  date
  recordedBy
  referenceId          # optional link to related record
  note

auditLogs/{logId}
  actorId
  action
  targetType
  targetId
  createdAt
  summary
```

Data model decisions such as whether dues are stored or calculated, and
how multiple families share household contributions, must be finalized
before production use. Avoid relying on client-side calculations alone
for sensitive financial totals.

## 11. Initial web deployment configuration

For a Vite app deployed from the monorepo, a possible `netlify.toml` is:

``` toml
[build]
  base = "web"
  command = "npm run build"
  publish = "dist"
```

If using React Router, add `web/public/_redirects`:

``` text
/* /index.html 200
```

Confirm the current Netlify build settings and free-tier limits at
deployment time.

## 12. Deferred features

Keep these out of the first release unless they become essential:

-   Multiple-mosque tenancy.
-   SMS/phone OTP authentication.
-   Firebase Cloud Functions.
-   Firebase Storage.
-   Push notifications.
-   Online payment gateway integration.
-   Public worshipper accounts.
-   Paid domain or paid hosting.
-   iOS release from the Windows development machine.

These features can add complexity, cost, or operational requirements.

## 13. Definition of a successful first release

The first release is ready for a controlled pilot when:

-   Admin can securely manage areas, houses, families, collectors, and
    contribution settings.
-   Collectors can access only assigned households.
-   Collectors can record all agreed payment methods.
-   Every payment has a unique receipt ID and a printable receipt.
-   Monthly dues, partial payments, and arrears calculate correctly.
-   Offline payments remain safely queued and synchronize without
    duplication.
-   Income and expenses can be recorded and reported.
-   Admin can view and export key reports.
-   Bengali and English interfaces work.
-   Firestore Security Rules prevent unauthorized access.
-   Backups and restore steps have been tested.
-   Web deployment and Android device testing are complete.

------------------------------------------------------------------------

## 14. Working agreement for step-by-step development

-   Complete one small step at a time.
-   Run the provided commands from the stated directory.
-   Share terminal errors or command output before moving on.
-   Do not skip security or backup steps.
-   Do not add paid services without first discussing the cost and
    alternatives.
-   Keep the first release focused on the one-mosque collection
    workflow.
-   Update this plan and the project documentation when a confirmed
    requirement changes.

**Next practical milestone:** Verify that the `web/` Vite project and
`mobile/` Flutter project have both been created successfully inside
`D:\Development\mosque-collection`. Then proceed to Firebase project
setup.
