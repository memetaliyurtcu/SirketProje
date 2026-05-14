const { cert, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
require('dotenv').config();

(async () => {
  const key = process.env.FIREBASE_PRIVATE_KEY;
  console.log("Raw Key Exists:", !!key);
  
  const formattedKey = key ? key.replace(/\\n/g, '\n') : undefined;
  
  // Try to initialize
  try {
    const serviceAccount = {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: formattedKey,
    };
    
    const app = initializeApp({
      credential: cert(serviceAccount)
    });
    
    console.log("Initialization successful for project:", process.env.FIREBASE_PROJECT_ID);
    
    // Test 1: Access Token
    console.log("Test 1: Generating Access Token...");
    await app.options.credential.getAccessToken();
    console.log("✅ Access Token generated.");
  
    // Test 2: Firestore (Default DB)
    console.log("Test 2: Accessing Firestore (Default)...");
    const db = getFirestore(app);
    try {
      const collections = await db.listCollections();
      console.log("✅ Firestore (Default) connected. Collections:", collections.map(c => c.id).join(', '));
    } catch (e) {
      console.error("❌ Firestore (Default) Failed:", e.message);
    }
  
    // Test 3: Firestore
    const firestoreDb = process.env.FIREBASE_DATABASE_ID || "(default)";
    console.log(`Test 3: Accessing Firestore (${firestoreDb})...`);
    const dbNamed = getFirestore(app, firestoreDb);
    try {
      const collectionsNamed = await dbNamed.listCollections();
      console.log(`✅ Firestore (${firestoreDb}) connected. Collections:`, collectionsNamed.map(c => c.id).join(', '));
    } catch (e) {
      console.error(`❌ Firestore (${firestoreDb}) Failed:`, e.message);
    }
    
    process.exit(0);
  
  } catch (error) {
    console.error("Initialization Error:", error);
    process.exit(1);
  }
  })();
