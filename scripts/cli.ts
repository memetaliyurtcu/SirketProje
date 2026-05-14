/**
 * Unified CMS-Template CLI.
 *
 * Usage:
 *   npm run cms -- <command> [args...]
 *   npx tsx scripts/cli.ts <command> [args...]
 *
 * Commands:
 *   add-locale <code> "<name>" "<native>" "<flag>" [ltr|rtl]
 *   seed
 *   create-admin
 *   sync-translations
 *   db:export [--out <file>] [--collections <c1,c2>]
 *   db:import --collection <name> --file <path> [--dry-run]
 *   db:restore --file <path> [--collections <c1,c2>] [--dry-run] [--merge]
 */
import { spawnSync } from "child_process"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const COMMANDS: Record<string, string> = {
  "add-locale": "add-locale.ts",
  seed: "seed-template.ts",
  "create-admin": "create-admin-user.ts",
  "sync-translations": "sync-translations.ts",
  "db:export": "export-firestore.ts",
  "db:import": "import-csv.ts",
  "db:restore": "restore-firestore.ts",
}

const ALIASES: Record<string, string> = {
  locale: "add-locale",
  restore: "db:restore",
  export: "db:export",
  import: "db:import",
  admin: "create-admin",
}

function printHelp() {
  console.log(`
CMS-Template CLI

Usage:
  npm run cms -- <command> [args...]
  npx tsx scripts/cli.ts <command> [args...]

Commands:
  add-locale <code> "<name>" "<native>" "<flag>" [ltr|rtl]
        Add a new locale (updates i18n/config.ts, proxy.ts, and messages/).

  seed  Seed Firestore with template placeholder content.

  create-admin
        Create a Firebase Auth user and promote it to the admin role.

  sync-translations
        Sync translation keys between JSON message files and Firestore.

  db:export [--out <file>] [--collections c1,c2]
        Dump Firestore collections to a timestamped JSON backup file.

  db:import --collection <name> --file <path.csv> [--dry-run]
        Bulk-import a CSV file into a Firestore collection.

  db:restore --file <path.json> [--collections c1,c2] [--dry-run] [--merge]
        Restore Firestore from a backup JSON produced by db:export.

Aliases:
  locale  → add-locale
  admin   → create-admin
  export  → db:export
  import  → db:import
  restore → db:restore
`)
}

const [, , rawCmd, ...rest] = process.argv

if (!rawCmd || rawCmd === "--help" || rawCmd === "-h") {
  printHelp()
  process.exit(0)
}

const cmd = ALIASES[rawCmd] ?? rawCmd
const scriptFile = COMMANDS[cmd]

if (!scriptFile) {
  console.error(`Unknown command: "${rawCmd}"\n`)
  printHelp()
  process.exit(1)
}

const scriptPath = path.join(__dirname, scriptFile)

const result = spawnSync("npx", ["tsx", scriptPath, ...rest], { stdio: "inherit", shell: true })

process.exit(result.status ?? 1)
