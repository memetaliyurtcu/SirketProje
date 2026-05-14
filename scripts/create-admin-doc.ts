/**
 * Create the Firestore `adminUsers/<uid>` document for an existing
 * Firebase Auth user. Uses the Admin SDK so it bypasses Firestore rules.
 *
 *   ADMIN_UID=...   ADMIN_EMAIL=...   [ADMIN_NAME=...]   [ADMIN_ROLE=admin|editor] \
 *   npx tsx scripts/create-admin-doc.ts
 *
 * Prefer scripts/create-admin-user.ts when you also need to create the
 * Auth user. This script is for the case where the Auth user already
 * exists (e.g. created via Firebase Console).
 */

import "dotenv/config"
import { initializeApp, cert, type ServiceAccount } from "firebase-admin/app"
import { getFirestore, Timestamp } from "firebase-admin/firestore"

const serviceAccount: ServiceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
}

const ADMIN_UID = process.env.ADMIN_UID
const ADMIN_EMAIL = process.env.ADMIN_EMAIL
const ADMIN_DISPLAY_NAME = process.env.ADMIN_NAME ?? "Admin User"
const ADMIN_ROLE = (process.env.ADMIN_ROLE ?? "admin") as "admin" | "editor"

function fail(message: string): never {
  console.error(`[create-admin-doc] ${message}`)
  process.exit(1)
}

if (!ADMIN_UID) fail("ADMIN_UID is required (Firebase Auth UID of the user)")
if (!ADMIN_EMAIL) fail("ADMIN_EMAIL is required")
if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
  fail("FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY must be set in .env")
}

const app = initializeApp({ credential: cert(serviceAccount) })
const FIRESTORE_DATABASE = process.env.FIREBASE_DATABASE_ID || "(default)"
const db = getFirestore(app, FIRESTORE_DATABASE)

async function createAdminDoc() {
  await db.collection("adminUsers").doc(ADMIN_UID!).set({
    email: ADMIN_EMAIL,
    displayName: ADMIN_DISPLAY_NAME,
    role: ADMIN_ROLE,
    isActive: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  })

  console.log("Admin document created:")
  console.log(`  uid:   ${ADMIN_UID}`)
  console.log(`  email: ${ADMIN_EMAIL}`)
  console.log(`  role:  ${ADMIN_ROLE}`)
  console.log("Log in at /admin/login")
}

createAdminDoc()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[create-admin-doc] Failed:", err)
    process.exit(1)
  })
