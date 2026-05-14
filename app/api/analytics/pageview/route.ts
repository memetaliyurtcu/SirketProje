import { NextRequest, NextResponse } from "next/server"
import { recordAnalyticsEvent, checkRateLimit, hashIp } from "@/lib/analytics-server"

// Helper to get country from various CDN/proxy headers or geo-IP lookup
async function getCountryFromRequest(req: NextRequest, ip: string): Promise<string> {
  // 1. Check common CDN headers
  const cfCountry = req.headers.get("cf-ipcountry") // Cloudflare
  if (cfCountry && cfCountry !== "XX") return cfCountry

  const vercelCountry = req.headers.get("x-vercel-ip-country") // Vercel
  if (vercelCountry) return vercelCountry

  const awsCountry = req.headers.get("cloudfront-viewer-country") // AWS CloudFront
  if (awsCountry) return awsCountry

  // 2. Check for local/development IPs
  if (!ip || ip === "unknown" || ip === "127.0.0.1" || ip === "::1" || 
      ip.startsWith("192.168.") || ip.startsWith("10.") || ip.startsWith("172.")) {
    return "Local"
  }

  // 3. Fallback to free geo-IP API (ip-api.com - 45 requests/min for free)
  try {
    const response = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`, {
      signal: AbortSignal.timeout(1000), // 1 second timeout
    })
    
    if (response.ok) {
      const data = await response.json()
      if (data.countryCode) return data.countryCode
    }
  } catch {
    // Geo-IP lookup failed, continue without country
  }

  return "Unknown"
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown"
    const hashedIp = hashIp(ip)
    
    // Rate Limit: 20 pageviews per minute per IP
    const allowed = await checkRateLimit(`pageview_${hashedIp}`, 20, 60)
    if (!allowed) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 })
    }

    const body = await req.json()
    const { path, contentType, contentId, referrerDomain, sessionId, uaFamily, type } = body

    if (!path && type !== "content_view") {
      return NextResponse.json({ error: "Missing path" }, { status: 400 })
    }

    // Get country from headers or geo-IP
    const country = body.country || await getCountryFromRequest(req, ip)

    await recordAnalyticsEvent({
      type: type || "page_view",
      path,
      contentType: contentType || "page",
      contentId,
      referrerDomain,
      country,
      sessionId,
      ipHash: hashedIp,
      uaFamily
    })

    return NextResponse.json({ success: true })

  } catch (error) {
    console.error("Analytics error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
