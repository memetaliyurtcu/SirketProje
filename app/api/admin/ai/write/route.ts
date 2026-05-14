import { type NextRequest, NextResponse } from "next/server"
import { withEditorAuth } from "@/lib/api-guard"
import { callClaude } from "@/lib/ai/client"

type WriteInstruction = "improve" | "shorten" | "lengthen" | "simplify" | "professional" | "friendly"

const INSTRUCTION_PROMPTS: Record<WriteInstruction, string> = {
  improve: "Improve the writing quality, clarity, and flow of the following text. Fix grammar and style issues. Output only the improved text, no explanations.",
  shorten: "Shorten the following text while preserving all key information. Output only the shortened text, no explanations.",
  lengthen: "Expand the following text with more detail and context. Keep the same tone. Output only the expanded text, no explanations.",
  simplify: "Simplify the following text for a general audience. Use plain language. Output only the simplified text, no explanations.",
  professional: "Rewrite the following text in a formal, professional tone suitable for academic or official publications. Output only the rewritten text.",
  friendly: "Rewrite the following text in a warm, approachable tone. Output only the rewritten text, no explanations.",
}

const SYSTEM = "You are an editorial assistant. Follow the user's writing instruction precisely. Output only the resulting text, nothing else."

/**
 * POST /api/admin/ai/write
 * Body: { text: string, instruction: WriteInstruction }
 * Returns: { result: string }
 *
 * Requires ANTHROPIC_API_KEY. Returns 503 when not configured.
 */
export const POST = withEditorAuth(async (request: NextRequest) => {
  const body = await request.json()
  const { text, instruction } = body as { text?: string; instruction?: string }

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json({ error: "text is required" }, { status: 400 })
  }

  if (!instruction || !(instruction in INSTRUCTION_PROMPTS)) {
    return NextResponse.json(
      { error: `instruction must be one of: ${Object.keys(INSTRUCTION_PROMPTS).join(", ")}` },
      { status: 400 },
    )
  }

  const prompt = INSTRUCTION_PROMPTS[instruction as WriteInstruction]
  const result = await callClaude(SYSTEM, `${prompt}\n\n${text.slice(0, 8000)}`, {
    maxTokens: 2048,
    temperature: 0.4,
  })

  if (result === null) {
    return NextResponse.json(
      { error: "AI writing assistant is not configured. Set ANTHROPIC_API_KEY to enable this feature." },
      { status: 503 },
    )
  }

  return NextResponse.json({ result: result.trim() })
})
