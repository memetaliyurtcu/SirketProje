import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { verifySessionCookie } from "@/lib/session"

export async function GET() {
  try {
    const cookieStore = await cookies()
    const sessionCookie = cookieStore.get("__session")?.value

    if (!sessionCookie) {
      return NextResponse.json({ isAdmin: false })
    }

    const user = await verifySessionCookie(sessionCookie)
    
    if (!user) {
      return NextResponse.json({ isAdmin: false })
    }

    return NextResponse.json({ 
      isAdmin: user.role === "admin",
      role: user.role,
    })
  } catch (error) {
    console.error("Error checking admin status:", error)
    return NextResponse.json({ isAdmin: false })
  }
}
