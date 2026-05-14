#!/usr/bin/env npx tsx
/**
 * Translation Sync Script
 * 
 * This script syncs translations between local JSON files (messages/*.json) and Firestore.
 * 
 * Usage:
 *   npx tsx scripts/sync-translations.ts import   - Import JSON files to Firestore
 *   npx tsx scripts/sync-translations.ts export   - Export Firestore to JSON files
 *   npx tsx scripts/sync-translations.ts migrate  - Import to Firestore, then delete local files
 *   npx tsx scripts/sync-translations.ts status   - Show sync status
 */

import * as fs from 'fs/promises'
import * as path from 'path'
import * as dotenv from 'dotenv'
import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

// Load environment variables from .env file
dotenv.config()

// Initialize Firebase Admin
if (getApps().length === 0) {
  const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  
  if (serviceAccountKey) {
    try {
      initializeApp({
        credential: cert(JSON.parse(serviceAccountKey))
      })
    } catch (error) {
      console.error('❌ Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:', error)
      process.exit(1)
    }
  } else if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    // Fallback to individual variables (matching lib/admin.ts)
    try {
      initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        })
      })
    } catch (error) {
      console.error('❌ Failed to initialize with individual variables:', error)
      process.exit(1)
    }
  } else {
    console.error('❌ Firebase credentials not found.')
    console.error('   Please set FIREBASE_SERVICE_ACCOUNT_KEY')
    console.error('   OR set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY')
    console.error('   in your .env file.\n')
    process.exit(1)
  }
}

// Connect to the Firestore database (matches lib/admin.ts)
const FIRESTORE_DATABASE = process.env.FIREBASE_DATABASE_ID || "(default)"
const db = getFirestore(getApps()[0], FIRESTORE_DATABASE)
const I18N_COLLECTION = 'i18n'
const MESSAGES_DIR = path.join(process.cwd(), 'messages')

// Supported locales — sourced from i18n/config.ts (single source of truth)
import { SUPPORTED_LOCALES as CONFIG_LOCALES } from '../i18n/config'
const SUPPORTED_LOCALES = [...CONFIG_LOCALES]

interface SyncStatus {
  locale: string
  hasLocalFile: boolean
  hasFirestore: boolean
  localKeyCount: number
  firestoreKeyCount: number
}

// Count keys in nested object
function countKeys(obj: Record<string, unknown>, prefix = ''): number {
  let count = 0
  for (const [key, value] of Object.entries(obj)) {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      count += countKeys(value as Record<string, unknown>, `${prefix}${key}.`)
    } else {
      count++
    }
  }
  return count
}

// Check if local JSON file exists
async function hasLocalFile(locale: string): Promise<boolean> {
  try {
    await fs.access(path.join(MESSAGES_DIR, `${locale}.json`))
    return true
  } catch {
    return false
  }
}

// Read local JSON file
async function readLocalFile(locale: string): Promise<Record<string, unknown> | null> {
  try {
    const filePath = path.join(MESSAGES_DIR, `${locale}.json`)
    const content = await fs.readFile(filePath, 'utf-8')
    return JSON.parse(content)
  } catch {
    return null
  }
}

// Read from Firestore
async function readFirestore(locale: string): Promise<Record<string, unknown> | null> {
  const doc = await db.collection(I18N_COLLECTION).doc(locale).get()
  if (!doc.exists) return null
  return doc.data()?.messages || null
}

// Write to Firestore
async function writeFirestore(locale: string, messages: Record<string, unknown>): Promise<void> {
  await db.collection(I18N_COLLECTION).doc(locale).set({
    messages,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: { uid: 'sync-script', email: 'system@sync' },
    approved: false
  }, { merge: true })
}

// Write local JSON file
async function writeLocalFile(locale: string, messages: Record<string, unknown>): Promise<void> {
  const filePath = path.join(MESSAGES_DIR, `${locale}.json`)
  const content = JSON.stringify(messages, null, 2) + '\n'
  await fs.writeFile(filePath, content, 'utf-8')
}

// Delete local JSON file
async function deleteLocalFile(locale: string): Promise<void> {
  const filePath = path.join(MESSAGES_DIR, `${locale}.json`)
  await fs.unlink(filePath)
}

// Get sync status for all locales
async function getSyncStatus(): Promise<SyncStatus[]> {
  const statuses: SyncStatus[] = []
  
  for (const locale of SUPPORTED_LOCALES) {
    const localData = await readLocalFile(locale)
    const firestoreData = await readFirestore(locale)
    
    statuses.push({
      locale,
      hasLocalFile: localData !== null,
      hasFirestore: firestoreData !== null,
      localKeyCount: localData ? countKeys(localData) : 0,
      firestoreKeyCount: firestoreData ? countKeys(firestoreData) : 0
    })
  }
  
  return statuses
}

// Import JSON files to Firestore
async function importToFirestore(): Promise<void> {
  console.log('📤 Importing JSON files to Firestore...\n')
  
  for (const locale of SUPPORTED_LOCALES) {
    const localData = await readLocalFile(locale)
    
    if (!localData) {
      console.log(`  ⏭️  ${locale}: No local file, skipping`)
      continue
    }
    
    const keyCount = countKeys(localData)
    await writeFirestore(locale, localData)
    console.log(`  ✅ ${locale}: Imported ${keyCount} keys to Firestore`)
  }
  
  console.log('\n✅ Import complete!')
}

// Export Firestore to JSON files
async function exportToFiles(): Promise<void> {
  console.log('📥 Exporting Firestore to JSON files...\n')
  
  for (const locale of SUPPORTED_LOCALES) {
    const firestoreData = await readFirestore(locale)
    
    if (!firestoreData) {
      console.log(`  ⏭️  ${locale}: No Firestore data, skipping`)
      continue
    }
    
    const keyCount = countKeys(firestoreData)
    await writeLocalFile(locale, firestoreData)
    console.log(`  ✅ ${locale}: Exported ${keyCount} keys to messages/${locale}.json`)
  }
  
  console.log('\n✅ Export complete!')
}

// Migrate: Import to Firestore, then delete local files (except en.json)
async function migrate(): Promise<void> {
  console.log('🔄 Migrating translations to Firestore...\n')
  
  // First import all
  await importToFirestore()
  
  console.log('\n🗑️  Removing local files (keeping en.json as backup)...\n')
  
  for (const locale of SUPPORTED_LOCALES) {
    if (locale === 'en') {
      console.log(`  ⏭️  ${locale}: Keeping as backup (source of truth)`)
      continue
    }
    
    const hasFile = await hasLocalFile(locale)
    if (hasFile) {
      await deleteLocalFile(locale)
      console.log(`  ✅ ${locale}: Deleted messages/${locale}.json`)
    }
  }
  
  console.log('\n✅ Migration complete! Firestore is now the source of truth.')
  console.log('   Note: en.json kept as backup. You can delete it manually if desired.')
}

// Show status
async function showStatus(): Promise<void> {
  console.log('📊 Translation Sync Status\n')
  
  const statuses = await getSyncStatus()
  
  console.log('Locale | Local File | Firestore | Local Keys | Firestore Keys')
  console.log('-------|------------|-----------|------------|---------------')
  
  for (const s of statuses) {
    const localStatus = s.hasLocalFile ? '✅' : '❌'
    const firestoreStatus = s.hasFirestore ? '✅' : '❌'
    console.log(
      `  ${s.locale}   |     ${localStatus}      |     ${firestoreStatus}     |    ${String(s.localKeyCount).padStart(4)}    |     ${String(s.firestoreKeyCount).padStart(4)}`
    )
  }
  
  console.log('')
}

// Main
const command = process.argv[2]

switch (command) {
  case 'import':
    importToFirestore()
    break
  case 'export':
    exportToFiles()
    break
  case 'migrate':
    migrate()
    break
  case 'status':
    showStatus()
    break
  default:
    console.log(`
Translation Sync Script

Usage:
  npx tsx scripts/sync-translations.ts <command>

Commands:
  import   - Import JSON files to Firestore
  export   - Export Firestore to JSON files
  migrate  - Import to Firestore, then delete local files
  status   - Show sync status
`)
}
