import { type NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/admin"
import { generateEmbedding, cosineSimilarity } from "@/lib/embeddings"
import { checkRateLimit, hashIp } from "@/lib/analytics-server"

const TOP_K = 10

/**
 * GET /api/search/semantic?q=<query>&locale=en&limit=10
 *
 * Returns the top-K documents most semantically similar to the query.
 * Results come from the contentEmbeddings collection which is populated by
 * the /api/admin/search/reindex endpoint.
 *
 * Falls back gracefully to TF-IDF when OPENAI_API_KEY is absent.
 */
export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown"
  const allowed = await checkRateLimit(`semantic_search_${hashIp(ip)}`, 30, 60)
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 })

  const { searchParams } = request.nextUrl
  const query = searchParams.get("q")?.trim()
  const locale = searchParams.get("locale") ?? "en"
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "10", 10), TOP_K)

  if (!query || query.length < 2) {
    return NextResponse.json({ results: [] })
  }

  const queryEmbedding = await generateEmbedding(query)

  // Load all embeddings (bounded at 5k documents — for large sites use a
  // proper vector database like Pinecone or Weaviate)
  const snap = await adminDb.collection("contentEmbeddings").limit(5000).get()

  const scored = snap.docs
    .map((doc) => {
      const d = doc.data()
      const embedding = d.embedding as number[] | undefined
      if (!embedding) return null

      const score = cosineSimilarity(queryEmbedding, embedding)
      return {
        id: d.documentId as string,
        collection: d.collection as string,
        type: d.type as string,
        title: (d[`title_${locale}`] as string) ?? (d.title as string) ?? "",
        description: (d[`description_${locale}`] as string) ?? (d.description as string) ?? "",
        slug: d.slug as string | undefined,
        score,
      }
    })
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)

  return NextResponse.json({ results: scored, query })
}
