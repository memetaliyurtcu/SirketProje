import "dotenv/config"
import { initializeApp, cert, type ServiceAccount } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"
import { getFirestore, Timestamp } from "firebase-admin/firestore"

const serviceAccount: ServiceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
}

const app = initializeApp({
  credential: cert(serviceAccount),
})

const auth = getAuth(app)
const db = getFirestore(app)

async function createAdminUser() {
  const email = process.env.EMAIL
  const password = process.env.PASSWORD
  const role = (process.env.ROLE as "admin" | "editor") || "editor"
  const displayName = process.env.DISPLAY_NAME || email?.split("@")[0]

  if (!email || !password) {
    console.error("ERROR: EMAIL and PASSWORD environment variables are required")
    console.log("\nUsage:")
    console.log(
      "EMAIL=admin@example.com PASSWORD=securepassword ROLE=admin npx tsx scripts/create-admin-user.ts"
    )
    process.exit(1)
  }

  try {
    // Check if user already exists
    let userRecord
    try {
      userRecord = await auth.getUserByEmail(email)
      console.log(`User already exists with UID: ${userRecord.uid}`)
    } catch {
      // User doesn't exist, create new one
      userRecord = await auth.createUser({
        email,
        password,
        displayName,
        emailVerified: true,
      })
      console.log(`Created new Firebase Auth user with UID: ${userRecord.uid}`)
    }

    // Create or update adminUsers document
    await db
      .collection("adminUsers")
      .doc(userRecord.uid)
      .set(
        {
          email: userRecord.email,
          displayName: userRecord.displayName || displayName,
          role,
          isActive: true,
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
        { merge: true }
      )

    console.log(`Created/updated adminUsers document for ${email} with role: ${role}`)
    console.log("\nAdmin user created successfully!")
    console.log(`Email: ${email}`)
    console.log(`Role: ${role}`)
    console.log(`UID: ${userRecord.uid}`)
  } catch (error) {
    console.error("Error creating admin user:", error)
    process.exit(1)
  }
}

createAdminUser()
