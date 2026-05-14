import { initializeApp, getApps, cert, type ServiceAccount } from "firebase-admin/app"
import { getFirestore } from "firebase-admin/firestore"
import { getStorage } from "firebase-admin/storage"
import { getAuth } from "firebase-admin/auth"

const formatPrivateKey = (key: string | undefined) => {
  if (!key) return undefined

  // Handle the case where the key might be wrapped in quotes
  let formattedKey = key
  if (formattedKey.startsWith('"') && formattedKey.endsWith('"')) {
    formattedKey = formattedKey.slice(1, -1)
  }

  // Replace literal '\n' with actual newlines
  // We use split/join which is often more reliable for all occurrences
  return formattedKey.replace(/\\n/g, "\n")
}

const hasCredentials = !!(
  process.env.FIREBASE_PROJECT_ID &&
  process.env.FIREBASE_CLIENT_EMAIL &&
  process.env.FIREBASE_PRIVATE_KEY
)

// Singleton pattern to prevent multiple initializations in dev (HMR)
let app: ReturnType<typeof initializeApp> | undefined
if (getApps().length > 0) {
  app = getApps()[0]
} else if (hasCredentials) {
  try {
    app = initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: formatPrivateKey(process.env.FIREBASE_PRIVATE_KEY),
      } as ServiceAccount),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    })
  } catch (error) {
    console.error("[Firebase Admin] Initialization failed:", error)
  }
}

// Connect to the named Firestore database (configurable via env)
const FIRESTORE_DATABASE = process.env.FIREBASE_DATABASE_ID || "(default)"

function requireApp(name: string) {
  if (!app) {
    throw new Error(
      `Firebase Admin is not initialised (missing env vars). ` +
        `Cannot access ${name}. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY.`
    )
  }
  return app
}

export const adminDb = new Proxy({} as ReturnType<typeof getFirestore>, {
  get(_target, prop) {
    return (getFirestore(requireApp("adminDb"), FIRESTORE_DATABASE) as never)[
      prop as keyof ReturnType<typeof getFirestore>
    ]
  },
})

export const adminStorage = new Proxy({} as ReturnType<typeof getStorage>, {
  get(_target, prop) {
    return (getStorage(requireApp("adminStorage")) as never)[
      prop as keyof ReturnType<typeof getStorage>
    ]
  },
})

export const adminAuth = new Proxy({} as ReturnType<typeof getAuth>, {
  get(_target, prop) {
    return (getAuth(requireApp("adminAuth")) as never)[prop as keyof ReturnType<typeof getAuth>]
  },
})

export const isAdminInitialized = () => app !== undefined

export default app
