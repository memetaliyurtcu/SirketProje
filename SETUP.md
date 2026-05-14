# Setup Guide

Step-by-step setup for a fresh clone of CMS-Template. For higher-level
notes on what to customise per project, see [TEMPLATE.md](./TEMPLATE.md).

## 1. Prerequisites

- Node.js 18+ (Node 20 LTS recommended)
- npm 10+
- A Firebase project (Auth + Firestore + Storage)

## 2. Install

```bash
npm install
cp .env.example .env
```

Fill in `.env` with values from your Firebase project — see comments in
the file. The required keys are `NEXT_PUBLIC_FIREBASE_*` (client SDK)
and `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` /
`FIREBASE_PRIVATE_KEY` / `FIREBASE_STORAGE_BUCKET` (Admin SDK).

## 3. Firebase project setup

1. **Authentication** → Sign-in method → enable Email/Password.
2. **Firestore Database** → Create database (production mode). Open the
   Rules tab and paste the contents of `firestore.rules`.
3. **Storage** → enable, then paste `storage.rules`.
4. **Project settings → Service accounts** → Generate new private key.
   Use the JSON values for the `FIREBASE_*` env vars in `.env`.
5. Update `firebase.json`:
   - `storage[].bucket` — set to your bucket name.

## 4. Create the first admin user

### Option A — script (recommended)

```bash
EMAIL=admin@yourdomain.com PASSWORD=changeme \
  ROLE=admin DISPLAY_NAME="Admin" \
  npm run admin:create
```

### Option B — admin doc only

If the Firebase Auth user already exists (created via console):

```bash
ADMIN_UID=<auth-uid> ADMIN_EMAIL=admin@yourdomain.com \
  ADMIN_NAME="Admin" ADMIN_ROLE=admin \
  npx tsx scripts/create-admin-doc.ts
```

### Option C — manual

In the Firebase Console, create the Auth user, then create a document
in the `adminUsers` collection whose document id matches the Auth UID:

```json
{
  "email": "admin@yourdomain.com",
  "displayName": "Admin",
  "role": "admin",
  "isActive": true,
  "createdAt": "<timestamp>",
  "updatedAt": "<timestamp>"
}
```

## 5. Optional: seed placeholder content

```bash
npm run seed
```

Creates one sample partner / project-activity / event / download so the
public site renders before you've added real content. Idempotent.

## 6. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Admin login is at
`/admin/login`.

## 7. User roles

- **admin**: full access — create / edit / delete content, manage users.
- **editor**: create and edit content; cannot delete or manage users.

The role is stored on the `adminUsers/{uid}` document and enforced in
both the API routes (`lib/api-guard.ts`) and Firestore rules.

## 8. Security features

- HTTP-only session cookies (5-day expiry, signed with `SESSION_SECRET`)
- Server-side session verification via Firebase Admin SDK
- RBAC at API + database level (`firestore.rules`)
- Storage rules restrict uploads to authenticated admins / editors
- Audit logging for every admin mutation
- Rate limiting on contact form and auth endpoints
- Maintenance mode gate in `proxy.ts` (admins bypass)

## 9. Troubleshooting

- **`Firebase: Error (auth/invalid-credential)`** — double-check
  `FIREBASE_PRIVATE_KEY` is a single line with `\n` escapes for newlines.
- **Static assets 404** — anything you reference under `/branding/...`
  or `/EU/...` must exist in `public/`. The template ships placeholders.
- **Translation key showing through** (e.g. `Home.heroTitle` rendered
  literally) — the namespace key isn't in `messages/<locale>.json`. Add
  it via `/admin/i18n` or directly in the JSON file.
