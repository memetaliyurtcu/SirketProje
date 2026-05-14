/**
 * Seed a fresh Firestore project with placeholder content.
 *
 *   npx tsx scripts/seed-template.ts
 *
 * Creates one sample partner, project-activity, event, and download so the
 * public site renders something on first boot. Safe to run multiple times —
 * documents are written with deterministic ids and `set` (idempotent).
 *
 * Replace this content via the admin CMS once you log in.
 */

import "dotenv/config"
import { initializeApp, cert, getApps, type ServiceAccount } from "firebase-admin/app"
import { getFirestore, Timestamp } from "firebase-admin/firestore"

const serviceAccount: ServiceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
}

if (!serviceAccount.projectId || !serviceAccount.clientEmail || !serviceAccount.privateKey) {
  console.error("[seed-template] Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY in .env")
  process.exit(1)
}

if (getApps().length === 0) initializeApp({ credential: cert(serviceAccount) })
const FIRESTORE_DATABASE = process.env.FIREBASE_DATABASE_ID || "(default)"
const db = getFirestore(getApps()[0], FIRESTORE_DATABASE)

const now = Timestamp.now()

async function seed() {
  console.log("[seed-template] Seeding placeholder content…")

  await db.collection("partners").doc("partner-coordinator").set({
    name: "Coordinator Organization",
    description: "Replace with the lead partner of your project.",
    website: "https://example.com",
    country: "—",
    logoPath: "/branding/partner-placeholder.svg",
    tags: ["coordinator"],
    order: 1,
    status: "published",
    createdAt: now,
    updatedAt: now,
  })

  await db.collection("projectActivities").doc("output-one").set({
    slug: "output-one",
    title: "Sample project activity",
    description: "Replace this entry from the admin CMS at /admin/project-activity.",
    content: [],
    category: "tpm",
    date: now,
    location: "—",
    coverImage: "/placeholder.svg",
    gallery: [],
    attachments: [],
    status: "published",
    underDevelopment: false,
    createdAt: now,
    updatedAt: now,
  })

  await db.collection("events").doc("event-sample").set({
    slug: "sample-event",
    title: "Sample event",
    description: "Replace from the admin CMS at /admin/events.",
    content: [],
    date: now,
    location: "—",
    coverImage: "/placeholder.svg",
    status: "published",
    createdAt: now,
    updatedAt: now,
  })

  await db.collection("downloads").doc("download-sample").set({
    title: "Sample download",
    description: "Replace from the admin CMS at /admin/downloads.",
    category: "newsletter",
    language: "en",
    fileType: "pdf",
    fileSize: 0,
    storagePath: "downloads/sample.pdf",
    downloadCount: 0,
    status: "published",
    createdAt: now,
    updatedAt: now,
  })

  console.log("[seed-template] ✓ partners/partner-coordinator")
  console.log("[seed-template] ✓ projectActivities/output-one")
  console.log("[seed-template] ✓ events/event-sample")
  console.log("[seed-template] ✓ downloads/download-sample")
  console.log("\nLog in at /admin/login to edit. (Run scripts/create-admin-user.ts first if you have no admin yet.)")
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[seed-template] Failed:", err)
    process.exit(1)
  })
