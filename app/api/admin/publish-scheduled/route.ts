// POST /api/admin/publish-scheduled
//
// Scans `events` and `publications` for draft documents whose `publishAt`
// timestamp has passed and flips their status to "published".
//
// Intended to be called by an external cron (e.g. GitHub Actions scheduled
// workflow, Vercel Cron Jobs, or a Docker `cron` sidecar) with a bearer token
// equal to the `CRON_SECRET` environment variable.
//
// GitHub Actions schedule (see .github/workflows/cron.yml):
//   on:
//     schedule:
//       - cron: '*/5 * * * *'   # every 5 minutes
//   jobs:
//     publish:
//       runs-on: ubuntu-latest
//       steps:
//         - run: |
//             curl -X POST "${{ secrets.SITE_URL }}/api/admin/publish-scheduled" \
//              -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
import { type NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/admin"
import { Timestamp, FieldValue } from "firebase-admin/firestore"
import { revalidatePath } from "next/cache"
import { recordSystemLog } from "@/lib/analytics-server"

const COLLECTIONS = ["events", "publications"] as const

function verifyCronAuth(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const auth = request.headers.get("authorization") ?? ""
  return auth === `Bearer ${secret}`
}

export async function POST(request: NextRequest) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const now = Timestamp.now()
  const published: { collection: string; id: string; title: string }[] = []
  const errors: string[] = []

  for (const collection of COLLECTIONS) {
    try {
      // Find drafts with a publishAt that has already passed
      const snapshot = await adminDb
        .collection(collection)
        .where("status", "==", "draft")
        .where("publishAt", "<=", now)
        .get()

      for (const doc of snapshot.docs) {
        try {
          await doc.ref.update({
            status: "published",
            updatedAt: FieldValue.serverTimestamp(),
          })
          published.push({
            collection,
            id: doc.id,
            title: String(doc.data().title ?? doc.id),
          })
        } catch (err) {
          errors.push(`${collection}/${doc.id}: ${err}`)
        }
      }

      // Invalidate ISR cache for affected collections
      if (snapshot.size > 0) {
        if (collection === "events") revalidatePath("/[locale]/events", "page")
        if (collection === "publications") revalidatePath("/[locale]/publications", "page")
      }
    } catch (err) {
      errors.push(`scan ${collection}: ${err}`)
    }
  }

  if (published.length > 0) {
    await recordSystemLog({
      level: "info",
      source: "api/publish-scheduled",
      message: `Published ${published.length} scheduled document(s)`,
      context: { published },
    })
  }

  return NextResponse.json({
    success: true,
    published: published.length,
    details: published,
    errors,
  })
}
