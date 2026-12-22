# Admin and user setup

This project has no Cloud Functions/Admin SDK backend. The web app can create Firebase Authentication email/password users (client SDK, secondary auth session) and write Firestore `users/{uid}` profiles for admins. Console/Admin SDK is still required to bootstrap the very first admin.

## Create the first admin

1. Open the Firebase Console for `mosque-collection-app`.
2. Go to **Authentication -> Users -> Add user** and create an email/password account.
3. Copy the new user's **UID**.
4. Go to **Firestore Database -> users -> Add document**.
5. Set **Document ID** to the UID and add these fields:

```text
displayName      string    Display name shown in the app
email            string    Same email used for sign-in
role             string    "admin"
assignedAreaIds  array     [] for admins
active           boolean   true
createdAt        timestamp current time
```

6. Sign in to the web app at `/signin`.

## Add a user (from app)

1. Sign in as admin and open **Users -> New user**.
2. Enter name/email/role/areas.
3. Leave UID blank and set a password to create a new Firebase Authentication account + Firestore profile.
4. To link an existing Auth account instead, paste its UID and leave password blank.
5. Share the password securely with the user. Password/email-auth changes are not managed in-app.

Required profile fields:

```text
displayName      string    User name
email            string    Sign-in email
role             string    "admin" or "collector"
assignedAreaIds  array     area IDs (collectors); [] for admins
active           boolean   true
createdAt        timestamp current time
```

Notes:
- Areas can also be assigned from **Areas -> Assign**.
- A user with no profile, or `active: false`, sees the access-pending screen.
- Console fallback: **Authentication -> Users** and **Firestore Database -> users**.

## Configure contributions

1. Sign in as an admin and open **Contribution types**.
2. Create each monthly contribution type with a name and default amount.
3. Deactivating a contribution type stops new collections but keeps existing
   history and dues.

Generating dues in advance is optional. Open **Dues** and select **Generate
dues** only if you want the expected amounts pre-created for reports. The
**Collections** page creates the due automatically when the first payment for
a family, type, and month is recorded.

## Record a payment

1. Open **Collections**.
2. Choose the month and contribution type.
3. Select an area or search by family name, house number, or contact number.
4. Select **Collect** on a family that has not paid for that month. The
   amount is the contribution type's default or the unpaid due balance.
5. Choose the payment method and collection date. For bKash, Nagad, Rocket,
   or bank deposits, enter the transaction or deposit reference.
6. Submit. The full contribution is recorded, the due is created or updated
   atomically, and the success notice shows the receipt ID
   (`R-YYYYMMDD-XXXXXXXXXXXX`). The payment appears under **Recent payments**.
7. Only one payment is allowed for the same family, contribution type, and
   month. Paid families show a **Paid** badge and cannot be collected again.
   Fully paid dues are also locked in **Dues**.

## Collector assignment

- Collectors see only areas listed in their `assignedAreaIds`.
- Collectors can read family records for assigned areas and can read the
  contribution types needed for collection.
- Collectors can create payment and due records for assigned-area families.
- Collectors cannot create, edit, or delete family, area, or contribution
  type records.
- Payment and due records are immutable from the client; corrections require
  a Console/Admin SDK workflow.

## Firestore rules and indexes

- Rules source: `firebase/firestore.rules`
- Indexes source: `firebase/firestore.indexes.json`
- Deploy: `firebase deploy --only firestore:rules,firestore:indexes --project mosque-collection-app`
- Run local rules tests: `firebase emulators:exec --only firestore "npm --prefix web run test:rules"`
