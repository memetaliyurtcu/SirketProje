import { adminDb, isAdminInitialized } from "./admin"
import type {
  Partner,
  ProjectActivity,
  Publication,
  Download as DownloadType,
  Event,
  Deliverable,
} from "./types"
import { getLocalizedValue } from "./utils"

/**
 * Server-side data fetching functions for public pages
 * These use the Firebase Admin SDK for server-side rendering
 */

// Helper to safely convert Firestore timestamps that might be stored in different formats
function safeToDate(value: unknown): Date | undefined {
  if (!value) return undefined
  // Firestore Timestamp with toDate method
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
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
  // Firestore Timestamp object with seconds/nanoseconds
  if (typeof value === "object" && value !== null && "_seconds" in value) {
    return new Date((value as { _seconds: number })._seconds * 1000)
  }
  return undefined
}

export async function getPartners(locale: string = "en"): Promise<Partner[]> {
  if (!isAdminInitialized()) return []
  try {
    const snapshot = await adminDb
      .collection("partners")
      .where("status", "==", "published")
      .orderBy("order", "asc")
      .get()

    return snapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        name: getLocalizedValue(data.name, locale),
        description: getLocalizedValue(data.description, locale),
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
        website: getLocalizedValue(data.website, locale),
      }
    }) as Partner[]
  } catch (error) {
    console.error("Error fetching partners:", error)
    return []
  }
}

export async function getProjectActivities(
  category?: string,
  limit?: number,
  locale: string = "en",
  excludeCategory?: string
): Promise<ProjectActivity[]> {
  if (!isAdminInitialized()) return []
  try {
    let ref = adminDb.collection("projectActivities").where("status", "==", "published")

    if (category) {
      ref = ref.where("category", "==", category) as typeof ref
    } else if (excludeCategory) {
      ref = ref.where("category", "!=", excludeCategory) as typeof ref
    }

    // Fetch all to sort in memory (safe for small collections, avoids index issues)
    const snapshot = await ref.get()

    let activities = snapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        title: getLocalizedValue(data.title, locale),
        description: getLocalizedValue(data.description, locale),
        date: safeToDate(data.date),
        endDate: safeToDate(data.endDate),
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
        gallery: data.gallery || [],
        category: data.category,
      }
    }) as ProjectActivity[]

    // Sort: Defined sortOrder (asc) -> Date (desc)
    activities.sort((a, b) => {
      // If both have sortOrder, compare sortOrder
      if (a.sortOrder !== undefined && b.sortOrder !== undefined) {
        return a.sortOrder - b.sortOrder
      }
      // If only a has sortOrder, it comes first
      if (a.sortOrder !== undefined) return -1
      // If only b has sortOrder, it comes first
      if (b.sortOrder !== undefined) return 1

      // Default: Sort by date descending (newest first)
      const dateA = a.date ? new Date(a.date).getTime() : 0
      const dateB = b.date ? new Date(b.date).getTime() : 0
      return dateB - dateA
    })

    if (limit) {
      activities = activities.slice(0, limit)
    }

    return activities
  } catch (error) {
    console.error("Error fetching project activities:", error)
    return []
  }
}

export async function getProjectActivityBySlug(
  slug: string,
  locale: string = "en"
): Promise<ProjectActivity | null> {
  if (!isAdminInitialized()) return null
  try {
    const snapshot = await adminDb
      .collection("projectActivities")
      .where("slug", "==", slug)
      .limit(1)
      .get()

    if (snapshot.empty) {
      return null
    }

    const doc = snapshot.docs[0]
    const data = doc.data()
    return {
      id: doc.id,
      ...data,
      title: getLocalizedValue(data.title, locale),
      description: getLocalizedValue(data.description, locale),
      date: safeToDate(data.date),
      endDate: safeToDate(data.endDate),
      createdAt: safeToDate(data.createdAt),
      updatedAt: safeToDate(data.updatedAt),
      gallery: data.gallery || [],
    } as ProjectActivity
  } catch (error) {
    console.error("Error fetching project activity by slug:", error)
    return null
  }
}

export async function getPublications(
  limit?: number,
  locale: string = "en"
): Promise<Publication[]> {
  if (!isAdminInitialized()) return []
  try {
    let ref = adminDb
      .collection("publications")
      .where("status", "==", "published")
      .orderBy("year", "desc")

    if (limit) {
      ref = ref.limit(limit) as typeof ref
    }

    const snapshot = await ref.get()

    return snapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        title: getLocalizedValue(data.title, locale),
        abstract: getLocalizedValue(data.abstract, locale),
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
      }
    }) as Publication[]
  } catch (error) {
    console.error("Error fetching publications:", error)
    return []
  }
}

export async function getPublicationBySlug(
  slug: string,
  locale: string = "en"
): Promise<Publication | null> {
  if (!isAdminInitialized()) return null
  try {
    const snapshot = await adminDb
      .collection("publications")
      .where("slug", "==", slug)
      .where("status", "==", "published")
      .limit(1)
      .get()

    if (snapshot.empty) return null

    const doc = snapshot.docs[0]
    const data = doc.data()
    return {
      id: doc.id,
      ...data,
      title: getLocalizedValue(data.title, locale),
      abstract: getLocalizedValue(data.abstract, locale),
      content: getLocalizedValue(data.content, locale), // Also content if exists
      createdAt: safeToDate(data.createdAt),
      updatedAt: safeToDate(data.updatedAt),
    } as Publication
  } catch (error) {
    console.error("Error fetching publication:", error)
    return null
  }
}

export async function getDownloads(
  category?: string,
  limit?: number,
  locale: string = "en"
): Promise<DownloadType[]> {
  if (!isAdminInitialized()) return []
  try {
    let ref = adminDb
      .collection("downloads")
      .where("status", "==", "published")
      .orderBy("createdAt", "desc")

    if (category) {
      ref = ref.where("category", "==", category) as typeof ref
    }

    if (limit) {
      ref = ref.limit(limit) as typeof ref
    }

    const snapshot = await ref.get()

    return snapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        title: getLocalizedValue(data.title, locale),
        description: getLocalizedValue(data.description, locale),
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
      }
    }) as DownloadType[]
  } catch (error) {
    console.error("Error fetching downloads:", error)
    return []
  }
}

export async function getDeliverables(
  limit?: number,
  locale: string = "en"
): Promise<Deliverable[]> {
  if (!isAdminInitialized()) return []
  try {
    let ref = adminDb
      .collection("deliverables")
      .where("status", "==", "published")
      .orderBy("date", "desc")

    if (limit) {
      ref = ref.limit(limit) as typeof ref
    }

    const snapshot = await ref.get()

    return snapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        title: getLocalizedValue(data.title, locale),
        description: getLocalizedValue(data.description, locale),
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
        date: safeToDate(data.date),
      }
    }) as Deliverable[]
  } catch (error) {
    console.error("Error fetching deliverables:", error)
    return []
  }
}

export async function getStats(): Promise<{
  partners: number
  activities: number
  deliverables: number
  countries: number
}> {
  if (!isAdminInitialized()) return { partners: 0, activities: 0, deliverables: 0, countries: 0 }
  try {
    const [partnersSnap, activitiesSnap, deliverablesSnap] = await Promise.all([
      adminDb.collection("partners").where("status", "==", "published").get(),
      adminDb.collection("projectActivities").where("status", "==", "published").get(),
      adminDb.collection("deliverables").where("status", "==", "published").get(),
    ])

    // Get unique countries from partners
    const countries = new Set<string>()
    partnersSnap.docs.forEach((doc) => {
      const country = doc.data().country
      if (country) countries.add(country)
    })

    return {
      partners: partnersSnap.size,
      activities: activitiesSnap.size,
      deliverables: deliverablesSnap.size,
      countries: countries.size || 3, // Fallback to minimum
    }
  } catch (error) {
    console.error("Error fetching stats:", error)
    return { partners: 0, activities: 0, deliverables: 0, countries: 3 }
  }
}

export async function getEvents(limit?: number, locale: string = "en"): Promise<Event[]> {
  if (!isAdminInitialized()) return []
  try {
    let ref = adminDb
      .collection("events")
      .where("status", "==", "published")
      .orderBy("date", "desc")

    if (limit) {
      ref = ref.limit(limit) as typeof ref
    }

    const snapshot = await ref.get()

    return snapshot.docs.map((doc) => {
      const data = doc.data()
      return {
        id: doc.id,
        ...data,
        title: getLocalizedValue(data.title, locale),
        description: getLocalizedValue(data.description, locale),
        date: safeToDate(data.date),
        endDate: safeToDate(data.endDate),
        createdAt: safeToDate(data.createdAt),
        updatedAt: safeToDate(data.updatedAt),
      }
    }) as Event[]
  } catch (error) {
    console.error("Error fetching events:", error)
    return []
  }
}

export async function getEventBySlug(slug: string, locale: string = "en"): Promise<Event | null> {
  if (!isAdminInitialized()) return null
  try {
    const snapshot = await adminDb
      .collection("events")
      .where("slug", "==", slug)
      .where("status", "==", "published")
      .limit(1)
      .get()

    if (snapshot.empty) return null

    const doc = snapshot.docs[0]
    const data = doc.data()
    return {
      id: doc.id,
      ...data,
      title: getLocalizedValue(data.title, locale),
      description: getLocalizedValue(data.description, locale),
      content: getLocalizedValue(data.content, locale),
      date: safeToDate(data.date),
      endDate: safeToDate(data.endDate),
      createdAt: safeToDate(data.createdAt),
      updatedAt: safeToDate(data.updatedAt),
    } as Event
  } catch (error) {
    console.error("Error fetching event:", error)
    return null
  }
}
