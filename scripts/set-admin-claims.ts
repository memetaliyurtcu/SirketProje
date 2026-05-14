/**
 * Script to set custom claims on Firebase Auth users based on their Firestore adminUsers records
 * 
 * Usage: npx tsx scripts/set-admin-claims.ts
 * 
 * This script:
 * 1. Reads all users from the adminUsers collection in the named database
 * 2. Sets custom claims on their Firebase Auth account (admin: true or editor: true)
 * 
 * These custom claims can then be used in Storage rules for authorization
 */

import { initializeApp, cert, type ServiceAccount } from "firebase-admin/app"
import { getFirestore } from "firebase-admin/firestore"
import { getAuth } from "firebase-admin/auth"
import * as dotenv from "dotenv"
import * as path from "path"

// Load environment variables from .env first, then .env.local
dotenv.config({ path: path.resolve(process.cwd(), ".env") })
dotenv.config({ path: path.resolve(process.cwd(), ".env.local"), override: true })

const formatPrivateKey = (key: string | undefined) => {
  if (!key) return undefined;
  let formattedKey = key;
  if (formattedKey.startsWith('"') && formattedKey.endsWith('"')) {
    formattedKey = formattedKey.slice(1, -1);
  }
  return formattedKey.replace(/\\n/g, "\n");
};

async function main() {
  console.log("🔧 Loading environment variables...")
  console.log("   FIREBASE_PROJECT_ID:", process.env.FIREBASE_PROJECT_ID ? "✓ Set" : "✗ Missing")
  console.log("   FIREBASE_CLIENT_EMAIL:", process.env.FIREBASE_CLIENT_EMAIL ? "✓ Set" : "✗ Missing")
  console.log("   FIREBASE_PRIVATE_KEY:", process.env.FIREBASE_PRIVATE_KEY ? "✓ Set" : "✗ Missing")

  if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !process.env.FIREBASE_PRIVATE_KEY) {
    console.error("\n❌ Missing required environment variables in .env.local")
    process.exit(1)
  }

  const serviceAccount: ServiceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: formatPrivateKey(process.env.FIREBASE_PRIVATE_KEY),
  }

  console.log("\n🔧 Initializing Firebase Admin SDK...")
  console.log("   Project ID:", serviceAccount.projectId)
  
  const app = initializeApp({
    credential: cert(serviceAccount),
  })

  // Connect to the Firestore database
  const FIRESTORE_DATABASE = process.env.FIREBASE_DATABASE_ID || "(default)"
  const db = getFirestore(app, FIRESTORE_DATABASE)
  const auth = getAuth(app)

  console.log(`\n📋 Fetching admin users from Firestore (${FIRESTORE_DATABASE} database)...`)
  
  const adminUsersSnapshot = await db.collection("adminUsers").get()
  
  if (adminUsersSnapshot.empty) {
    console.log("❌ No admin users found in the adminUsers collection!")
    process.exit(1)
  }

  console.log(`   Found ${adminUsersSnapshot.size} admin user(s)\n`)

  for (const doc of adminUsersSnapshot.docs) {
    const userData = doc.data()
    const uid = doc.id
    
    console.log(`👤 Processing user: ${userData.email || uid}`)
    console.log(`   UID: ${uid}`)
    console.log(`   Role: ${userData.role}`)
    console.log(`   Active: ${userData.isActive}`)

    if (!userData.isActive) {
      console.log(`   ⏭️  Skipping inactive user`)
      continue
    }

    // Prepare custom claims based on role
    const customClaims: Record<string, boolean> = {}
    
    if (userData.role === "admin") {
      customClaims.admin = true
      customClaims.editor = true // Admins also have editor privileges
    } else if (userData.role === "editor") {
      customClaims.editor = true
    }

    try {
      // Set custom claims on the user
      await auth.setCustomUserClaims(uid, customClaims)
      console.log(`   ✅ Set custom claims:`, customClaims)
    } catch (error) {
      console.error(`   ❌ Error setting claims for ${uid}:`, error)
    }

    console.log("")
  }

  console.log("🎉 Done! Custom claims have been set.")
  console.log("\n⚠️  Important: Users must sign out and sign back in to get the new claims.")
  console.log("   Alternatively, call auth.currentUser.getIdToken(true) to force a refresh.")
  
  process.exit(0)
}

main().catch((error) => {
  console.error("Fatal error:", error)
  process.exit(1)
})
