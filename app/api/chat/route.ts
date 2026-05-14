import { type NextRequest, NextResponse } from "next/server"
import { checkRateLimit, hashIp } from "@/lib/analytics-server"
import { callClaude } from "@/lib/ai/client"
import { adminDb } from "@/lib/admin"
import { generateEmbedding, cosineSimilarity } from "@/lib/embeddings"

interface ChatMessage {
  role: "user" | "assistant"
  content: string
}

const SYSTEM_PROMPT = `You are a helpful assistant for an Erasmus+ project website. You answer visitor questions based only on the provided context about the project's content (events, publications, activities, and partners). If the answer is not in the context, say so politely and suggest the visitor use the contact form. Be friendly, concise, and professional. Always respond in the same language the user is writing in.`

/**
 * POST /api/chat
 * Body: { messages: ChatMessage[], locale?: string }
 * Returns: { reply: string }
 *
 * RAG flow:
 * 1. Embed the latest user message
 * 2. Find the top 3 most relevant content pieces from contentEmbeddings
 * 3. Build a context string
 * 4. Call Claude with system + context + conversation history
 *
 * Requires ANTHROPIC_API_KEY. Returns a polite 503 when not configured.
 * Rate-limited at 10 messages / minute per IP.
 */
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown"
  const allowed = await checkRateLimit(`chat_${hashIp(ip)}`, 10, 60)
  if (!allowed) {
    return NextResponse.json({ reply: "You're sending messages too quickly. Please slow down." }, { status: 429 })
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { reply: "The AI chat feature is not configured on this site yet. Please use the contact form to get in touch." },
      { status: 503 },
    )
  }

  let body: { messages?: ChatMessage[]; locale?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const { messages = [], locale = "en" } = body

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: "messages array is required" }, { status: 400 })
  }

  // Keep last 10 messages to stay within context limits
  const history = messages.slice(-10)
  const latestUserMsg = [...history].reverse().find((m) => m.role === "user")?.content ?? ""

  // --- RAG: retrieve relevant context ---
  let context = ""
  try {
    const queryEmbedding = await generateEmbedding(latestUserMsg)
    const snap = await adminDb.collection("contentEmbeddings").limit(2000).get()

    const scored = snap.docs
      .map((doc) => {
        const d = doc.data()
        const embedding = d.embedding as number[] | undefined
        if (!embedding) return null
        return {
          title: (d[`title_${locale}`] as string) ?? (d.title as string) ?? "",
          description: (d[`description_${locale}`] as string) ?? (d.description as string) ?? "",
          type: d.type as string,
          score: cosineSimilarity(queryEmbedding, embedding),
        }
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)

    if (scored.length > 0) {
      context = scored
        .map((r) => `[${r.type}] ${r.title}${r.description ? `: ${r.description.slice(0, 300)}` : ""}`)
        .join("\n\n")
    }
  } catch {
    // Non-fatal — proceed without context
  }

  const systemWithContext = context
    ? `${SYSTEM_PROMPT}\n\n---\nRelevant site content:\n${context}\n---`
    : SYSTEM_PROMPT

  // Validate message roles
  const validMessages = history.filter((m) => m.role === "user" || m.role === "assistant")
  if (validMessages.length === 0) {
    return NextResponse.json({ error: "No valid messages" }, { status: 400 })
  }

  const reply = await callClaude(
    systemWithContext,
    validMessages[validMessages.length - 1].content,
    {
      maxTokens: 512,
      temperature: 0.5,
      model: "claude-haiku-4-5-20251001",
    },
  )

  if (reply === null) {
    return NextResponse.json({ reply: "Sorry, I couldn't process your message. Please try again." })
  }

  return NextResponse.json({ reply: reply.trim() })
}
