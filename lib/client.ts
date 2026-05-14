import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app"
import { getFirestore, type Firestore } from "firebase/firestore"
import { getStorage, type FirebaseStorage } from "firebase/storage"
import { getAuth, type Auth } from "firebase/auth"
import { firebaseConfig } from "./config"

// Singleton pattern for Firebase client — graceful when credentials are absent (e.g. build time)
let _app: FirebaseApp | null = null
try {
  _app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
} catch {
  // Missing / invalid credentials — will be caught at request time
}

const FIRESTORE_DATABASE = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID || "(default)"

function requireClientApp(name: string): FirebaseApp {
  if (!_app) {
    throw new Error(
      `Firebase client is not initialised (missing NEXT_PUBLIC_FIREBASE_* env vars). Cannot access ${name}.`,
    )
  }
  return _app
}

export const db: Firestore = new Proxy({} as Firestore, {
  get(_t, prop) {
    return (getFirestore(requireClientApp("db"), FIRESTORE_DATABASE) as never)[prop as keyof Firestore]
  },
})

export const storage: FirebaseStorage = new Proxy({} as FirebaseStorage, {
  get(_t, prop) {
    return (getStorage(requireClientApp("storage")) as never)[prop as keyof FirebaseStorage]
  },
})

export const auth: Auth = new Proxy({} as Auth, {
  get(_t, prop) {
    return (getAuth(requireClientApp("auth")) as never)[prop as keyof Auth]
  },
})

export default _app
