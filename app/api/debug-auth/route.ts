import { NextResponse } from "next/server";

export async function GET() {
  const key = process.env.FIREBASE_PRIVATE_KEY;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

  let formattedKey = undefined;
  if (key) {
    formattedKey = key;
    if (formattedKey.startsWith('"') && formattedKey.endsWith('"')) {
      formattedKey = formattedKey.slice(1, -1);
    }
    formattedKey = formattedKey.replace(/\\n/g, "\n");
  }

  const debugInfo = {
    PROJECT_ID: projectId,
    CLIENT_EMAIL: clientEmail,
    KEY_EXISTS: !!key,
    KEY_RAW_LENGTH: key ? key.length : 0,
    KEY_FORMATTED_LENGTH: formattedKey ? formattedKey.length : 0,
    KEY_HAS_LITERAL_SLASH_N: key ? key.includes("\\n") : false,
    KEY_HAS_REAL_NEWLINE: formattedKey ? formattedKey.includes("\n") : false,
    KEY_START: key ? key.substring(0, 30) : "N/A",
    KEY_END: key ? key.substring(key.length - 30) : "N/A",
  };

  return NextResponse.json(debugInfo);
}
