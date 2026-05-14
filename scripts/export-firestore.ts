/**
 * Export all Firestore collections to a single JSON file.
 *
 * Usage:
 *   npx tsx scripts/export-firestore.ts
 *   npx tsx scripts/export-firestore.ts --out ./backup-2024.json
 *   npx tsx scripts/export-firestore.ts --collections events,publications,partners
 *
 * Required env vars (auto-loaded from .env):
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 */
import { writeFileSync } from "fs"
import { resolve } from "path"
import { initializeApp, cert, type ServiceAccount } from "firebase-admin/app"
import { getFirestore, Timestamp } from "firebase-admin/firestore"
import * as dotenv from "dotenv"

dotenv.config({ path: resolve(process.cwd(), ".env") })

// ── Parse CLI args ──────────────────────────────────────────────────────────
const args = process.argv.slice(2)
function getArg(flag: string): string | undefined {
  const idx = args.indexOf(flag)
  return idx !== -1 ? args[idx + 1] : undefined
}

const outPath = getArg("--out") ?? `./firestore-export-${new Date().toISOString().replace(/[:.]/g, "-")}.json`
const collectionsArg = getArg("--collections")

// ── All CMS collections ─────────────────────────────────────────────────────
const ALL_COLLECTIONS = [
  "events",
  "publications",
  "downloads",
  "partners",
  "projectActivities",
  "sitePages",
  "contactMessages",
  "adminUsers",
  "deliverables",
  "auditLogs",
  "analyticsDaily",
  "systemLogs",
  "settings",
  "searchLogs",
  "revisions",
  "revisionPointers",
]

const targetCollections = collectionsArg
  ? collectionsArg.split(",").map((c) => c.trim())
  : ALL_COLLECTIONS

// ── Firebase init ───────────────────────────────────────────────────────────
const serviceAccount: ServiceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
}

initializeApp({ credential: cert(serviceAccount) })
const db = getFirestore()

// ── Helpers ─────────────────────────────────────────────────────────────────
function serializeValue(value: unknown): unknown {
  if (value instanceof Timestamp) return value.toDate().toISOString()
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map(serializeValue)
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, serializeValue(v)])
    )
  }
  return value
}

// ── Main export ─────────────────────────────────────────────────────────────
async function main() {
  console.log(`Exporting ${targetCollections.length} collections…`)

  const output: Record<string, Record<string, unknown>> = {}
  let totalDocs = 0

  for (const collectionName of targetCollections) {
    console.log(`  • ${collectionName}`)
    try {
      const snapshot = await db.collection(collectionName).get()
      const docs: Record<string, unknown> = {}
      snapshot.forEach((doc) => {
        docs[doc.id] = serializeValue({ id: doc.id, ...doc.data() })
        totalDocs++
      })
      output[collectionName] = docs
      console.log(`    ${snapshot.size} documents`)
    } catch (err) {
      console.warn(`    ⚠ Failed to export ${collectionName}: ${err}`)
      output[collectionName] = {}
    }
  }

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    projectId: process.env.FIREBASE_PROJECT_ID,
    collections: targetCollections,
    totalDocuments: totalDocs,
    data: output,
  }

  const absOut = resolve(process.cwd(), outPath)
  writeFileSync(absOut, JSON.stringify(exportPayload, null, 2), "utf-8")

  console.log(`\n✓ Exported ${totalDocs} documents across ${targetCollections.length} collections`)
  console.log(`  → ${absOut}`)
  process.exit(0)
}

main().catch((err) => {
  console.error("Export failed:", err)
  process.exit(1)
})
