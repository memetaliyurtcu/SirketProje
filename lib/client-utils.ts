import { Timestamp } from "firebase/firestore"

/**
 * Safely convert various timestamp formats to Date objects
 * Works with Firebase Client SDK timestamps, Date objects, strings, and serialized formats
 */
export function safeToDate(value: unknown): Date | undefined {
  if (!value) return undefined
  
  // Firebase Timestamp with toDate method
  if (value instanceof Timestamp) {
    return value.toDate()
  }
  
  // Object with toDate method (Firestore Timestamp)
  if (typeof value === "object" && value !== null && "toDate" in value && typeof (value as { toDate: () => Date }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate()
  }
  
  // Already a Date
  if (value instanceof Date) {
    return value
  }
  
  // String date
  if (typeof value === "string") {
    const parsed = new Date(value)
    return isNaN(parsed.getTime()) ? undefined : parsed
  }
  
  // Firestore Timestamp object with seconds/nanoseconds (_seconds for serialized)
  if (typeof value === "object" && value !== null) {
    if ("_seconds" in value) {
      return new Date((value as { _seconds: number })._seconds * 1000)
    }
    if ("seconds" in value) {
      return new Date((value as { seconds: number }).seconds * 1000)
    }
  }
  
  return undefined
}
