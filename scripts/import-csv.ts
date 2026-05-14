/**
 * Bulk-import CSV data into a Firestore collection.
 *
 * Usage:
 *   npx tsx scripts/import-csv.ts --collection events --file ./events.csv
 *   npx tsx scripts/import-csv.ts --collection publications --file ./pubs.csv --dry-run
 *
 * CSV format:
 *   - First row: column headers (mapped to Firestore field names)
 *   - Special columns: "date", "endDate", "publishAt", "createdAt", "updatedAt"
 *     are parsed as ISO 8601 strings and stored as Firestore Timestamps.
 *   - Column "id": if present, used as the document ID (upsert); otherwise auto-ID.
 *   - Column "status": defaults to "draft" if absent.
 *
 * Required env vars: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 */
import { readFileSync } from "fs"
import { resolve } from "path"
import { initializeApp, cert, type ServiceAccount } from "firebase-admin/app"
import { getFirestore, Timestamp } from "firebase-admin/firestore"
import * as dotenv from "dotenv"

dotenv.config({ path: resolve(process.cwd(), ".env") })

// ── CLI args ────────────────────────────────────────────────────────────────
const args = process.argv.slice(2)
function getArg(flag: string): string | undefined {
  const idx = args.indexOf(flag)
  return idx !== -1 ? args[idx + 1] : undefined
}

const collection = getArg("--collection")
const file = getArg("--file")
const dryRun = args.includes("--dry-run")
const batchSize = parseInt(getArg("--batch") ?? "500", 10)

if (!collection || !file) {
  console.error("Usage: tsx scripts/import-csv.ts --collection <name> --file <path> [--dry-run]")
  process.exit(1)
}

// Narrowed to string after the guard above
const col = collection as string
const filePath = file as string

// ── Firebase ────────────────────────────────────────────────────────────────
const serviceAccount: ServiceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
}
initializeApp({ credential: cert(serviceAccount) })
const db = getFirestore()

// ── CSV parser (no external deps) ──────────────────────────────────────────
function parseCsv(content: string): Record<string, string>[] {
  const lines = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n")
  if (lines.length < 2) return []

  function parseRow(line: string): string[] {
    const result: string[] = []
    let current = ""
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i++ }
        else inQuotes = !inQuotes
      } else if (ch === "," && !inQuotes) {
        result.push(current); current = ""
      } else {
        current += ch
      }
    }
    result.push(current)
    return result
  }

  const headers = parseRow(lines[0])
  return lines
    .slice(1)
    .filter((l) => l.trim())
    .map((line) => {
      const values = parseRow(line)
      return Object.fromEntries(headers.map((h, i) => [h.trim(), (values[i] ?? "").trim()]))
    })
}

// ── Field coercion ──────────────────────────────────────────────────────────
const DATE_FIELDS = ["date", "endDate", "publishAt", "createdAt", "updatedAt"]
const NUMBER_FIELDS = ["year", "order", "fileSize", "downloadCount", "sortOrder", "participants"]
const BOOLEAN_FIELDS = ["dateTBD", "underDevelopment"]
const ARRAY_FIELDS = ["tags", "keywords", "authors", "gallery", "attachments"]

function coerceRow(row: Record<string, string>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, val] of Object.entries(row)) {
    if (val === "") { result[key] = null; continue }
    if (DATE_FIELDS.includes(key)) {
      const d = new Date(val)
      result[key] = isNaN(d.getTime()) ? null : Timestamp.fromDate(d)
    } else if (NUMBER_FIELDS.includes(key)) {
      result[key] = parseFloat(val)
    } else if (BOOLEAN_FIELDS.includes(key)) {
      result[key] = val.toLowerCase() === "true"
    } else if (ARRAY_FIELDS.includes(key)) {
      result[key] = val.split("|").map((s) => s.trim()).filter(Boolean)
    } else {
      result[key] = val
    }
  }
  if (!result.status) result.status = "draft"
  if (!result.createdAt) result.createdAt = Timestamp.now()
  if (!result.updatedAt) result.updatedAt = Timestamp.now()
  return result
}

// ── Main ────────────────────────────────────────────────────────────────────
async function main() {
  const content = readFileSync(resolve(process.cwd(), filePath), "utf-8")
  const rows = parseCsv(content)

  console.log(`Parsed ${rows.length} rows from ${filePath}`)
  if (dryRun) console.log("DRY RUN — no writes will be performed\n")

  let imported = 0
  let skipped = 0
  const errors: string[] = []

  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize)
    if (!dryRun) {
      const batch = db.batch()
      for (const row of chunk) {
        const docData = coerceRow(row)
        const docId = typeof docData.id === "string" ? (docData.id as string) : undefined
        delete docData.id
        const ref = docId
          ? db.collection(col).doc(docId)
          : db.collection(col).doc()
        batch.set(ref, docData, { merge: true })
        imported++
      }
      try {
        await batch.commit()
        process.stdout.write(`\r  Imported ${imported}/${rows.length}…`)
      } catch (err) {
        errors.push(`Batch ${Math.floor(i / batchSize)}: ${err}`)
        skipped += chunk.length
      }
    } else {
      for (const row of chunk) {
        console.log(JSON.stringify(coerceRow(row), null, 2).split("\n").slice(0, 5).join("\n") + "\n  …")
        imported++
      }
    }
  }

  console.log(`\n\n✓ ${dryRun ? "Would import" : "Imported"} ${imported} documents into ${col}`)
  if (skipped) console.warn(`  ⚠ Skipped ${skipped} documents due to errors`)
  if (errors.length) errors.forEach((e) => console.error("  ✗", e))

  process.exit(errors.length ? 1 : 0)
}

main().catch((err) => {
  console.error("Import failed:", err)
  process.exit(1)
})
