/**
 * Restore Firestore collections from a JSON export produced by export-firestore.ts.
 *
 * Usage:
 *   npx tsx scripts/restore-firestore.ts --file ./firestore-export-2024-01-01.json
 *   npx tsx scripts/restore-firestore.ts --file ./backup.json --collections events,publications
 *   npx tsx scripts/restore-firestore.ts --file ./backup.json --dry-run
 *   npx tsx scripts/restore-firestore.ts --file ./backup.json --merge   (merge, don't overwrite)
 *
 * Required env vars (auto-loaded from .env):
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 */
import { readFileSync } from "fs"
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
function hasFlag(flag: string): boolean {
  return args.includes(flag)
}

const filePath = getArg("--file")
if (!filePath) {
  console.error("Error: --file <path> is required")
  process.exit(1)
}

const collectionsArg = getArg("--collections")
const isDryRun = hasFlag("--dry-run")
const isMerge = hasFlag("--merge")
const BATCH_SIZE = 400

// ── Firebase init ───────────────────────────────────────────────────────────
const serviceAccount: ServiceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
}

initializeApp({ credential: cert(serviceAccount) })
const db = getFirestore()

// ── Helpers ─────────────────────────────────────────────────────────────────
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/

function deserializeValue(value: unknown): unknown {
  if (typeof value === "string" && ISO_RE.test(value)) {
    return Timestamp.fromDate(new Date(value))
  }
  if (Array.isArray(value)) return value.map(deserializeValue)
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, deserializeValue(v)])
    )
  }
  return value
}

// ── Main restore ────────────────────────────────────────────────────────────
async function main() {
  const absPath = resolve(process.cwd(), filePath!)
  console.log(`Reading export from: ${absPath}`)

  const raw = JSON.parse(readFileSync(absPath, "utf-8")) as {
    exportedAt?: string
    projectId?: string
    collections?: string[]
    totalDocuments?: number
    data: Record<string, Record<string, unknown>>
  }

  if (raw.exportedAt) console.log(`Export date: ${raw.exportedAt}`)
  if (raw.projectId) console.log(`Source project: ${raw.projectId}`)
  if (isDryRun) console.log("DRY RUN — no writes will be performed\n")
  if (isMerge) console.log("MERGE mode — existing fields not in backup are preserved\n")

  const allCollections = Object.keys(raw.data)
  const targetCollections = collectionsArg
    ? collectionsArg.split(",").map((c) => c.trim()).filter((c) => allCollections.includes(c))
    : allCollections

  let totalRestored = 0
  let totalSkipped = 0

  for (const collectionName of targetCollections) {
    const docs = raw.data[collectionName]
    const docIds = Object.keys(docs)
    console.log(`\n  • ${collectionName} (${docIds.length} docs)`)

    if (docIds.length === 0) continue

    // Write in batches of BATCH_SIZE
    for (let i = 0; i < docIds.length; i += BATCH_SIZE) {
      const chunk = docIds.slice(i, i + BATCH_SIZE)
      if (!isDryRun) {
        const batch = db.batch()
        for (const docId of chunk) {
          const rawDoc = docs[docId] as Record<string, unknown>
          // Strip the synthesized `id` field that was added during export
          const { id: _id, ...fields } = rawDoc
          const deserialized = deserializeValue(fields) as Record<string, unknown>
          const ref = db.collection(collectionName).doc(docId)
          if (isMerge) {
            batch.set(ref, deserialized, { merge: true })
          } else {
            batch.set(ref, deserialized)
          }
        }
        await batch.commit()
      }
      totalRestored += chunk.length
    }

    console.log(`    ${isDryRun ? "(dry-run) would restore" : "restored"} ${docIds.length} documents`)
  }

  const skippedCollections = allCollections.filter((c) => !targetCollections.includes(c))
  totalSkipped = skippedCollections.reduce((n, c) => n + Object.keys(raw.data[c]).length, 0)

  console.log(`\n${isDryRun ? "✓ Dry run complete" : "✓ Restore complete"}`)
  console.log(`  Restored: ${totalRestored} documents across ${targetCollections.length} collections`)
  if (totalSkipped > 0) {
    console.log(`  Skipped:  ${totalSkipped} documents in [${skippedCollections.join(", ")}]`)
  }
  process.exit(0)
}

main().catch((err) => {
  console.error("Restore failed:", err)
  process.exit(1)
})
