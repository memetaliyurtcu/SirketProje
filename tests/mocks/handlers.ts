/**
 * MSW Request Handlers
 * 
 * Mock HTTP handlers for API routes during testing
 */

import { http, HttpResponse } from 'msw'

const baseUrl = 'http://localhost:3000'

// ============================================
// Rate Limit Tracking
// ============================================
const rateLimitCounts = new Map<string, number>()

export function resetRateLimits() {
  rateLimitCounts.clear()
}

function checkRateLimit(key: string, limit: number): boolean {
  const count = rateLimitCounts.get(key) || 0
  if (count >= limit) {
    return false
  }
  rateLimitCounts.set(key, count + 1)
  return true
}

// ============================================
// Auth Handlers
// ============================================
export const authHandlers = [
  // POST /api/auth/session
  http.post(`${baseUrl}/api/auth/session`, async ({ request }) => {
    const body = await request.json() as { idToken?: string }
    
    if (!body.idToken) {
      return HttpResponse.json({ error: 'ID token is required' }, { status: 400 })
    }

    if (body.idToken === 'invalid-token') {
      return HttpResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    if (body.idToken === 'unauthorized-user') {
      return HttpResponse.json({ error: 'User not authorized for admin access' }, { status: 403 })
    }

    return HttpResponse.json({
      success: true,
      user: {
        uid: 'test-user-uid',
        email: 'test@example.com',
        displayName: 'Test User',
        role: 'admin',
      },
    })
  }),

  // GET /api/auth/session
  http.get(`${baseUrl}/api/auth/session`, ({ cookies }) => {
    if (cookies.__session) {
      return HttpResponse.json({
        user: {
          uid: 'test-user-uid',
          email: 'test@example.com',
          displayName: 'Test User',
          role: 'admin',
        },
      })
    }
    return HttpResponse.json({ user: null })
  }),

  // POST /api/auth/logout
  http.post(`${baseUrl}/api/auth/logout`, () => {
    return HttpResponse.json({ success: true })
  }),
]

// ============================================
// Download Handlers
// ============================================
export const downloadHandlers = [
  // POST /api/downloads/:id/track
  http.post(`${baseUrl}/api/downloads/:id/track`, async ({ params, request }) => {
    const { id } = params as { id: string }
    const clientIp = request.headers.get('x-forwarded-for') || 'unknown'
    
    // Rate limit check
    if (!checkRateLimit(`download_${clientIp}`, 10)) {
      return HttpResponse.json(
        { success: false, error: 'Too many download requests. Please wait.' },
        { status: 429 }
      )
    }

    // Bot detection
    const userAgent = request.headers.get('user-agent') || ''
    if (/bot|crawler|spider|curl/i.test(userAgent)) {
      return HttpResponse.json(
        { success: false, error: 'Automated downloads not allowed' },
        { status: 403 }
      )
    }

    if (id === 'not-found') {
      return HttpResponse.json({ success: false, error: 'Download not found' }, { status: 404 })
    }

    if (id === 'unpublished') {
      return HttpResponse.json({ success: false, error: 'Download not available' }, { status: 404 })
    }

    return HttpResponse.json({
      success: true,
      downloadUrl: `https://storage.example.com/signed/${id}?expires=12345`,
      fileName: 'Test Document.pdf',
    })
  }),
]

// ============================================
// Contact Handlers
// ============================================
export const contactHandlers = [
  // POST /api/contact
  http.post(`${baseUrl}/api/contact`, async ({ request }) => {
    const clientIp = request.headers.get('x-forwarded-for') || 'unknown'
    
    // Rate limit check
    if (!checkRateLimit(`contact_${clientIp}`, 5)) {
      return HttpResponse.json(
        { success: false, error: 'Too many requests. Please try again later.' },
        { status: 429 }
      )
    }

    const body = await request.json() as { 
      name?: string
      email?: string
      message?: string
      website?: string // Honeypot
    }

    // Honeypot check - silently accept
    if (body.website) {
      return HttpResponse.json({ success: true })
    }

    // Validation
    const errors: Record<string, string> = {}
    if (!body.name || body.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters'
    }
    if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      errors.email = 'Invalid email address'
    }
    if (!body.message || body.message.trim().length < 10) {
      errors.message = 'Message must be at least 10 characters'
    }
    if (body.message && body.message.length > 2000) {
      errors.message = 'Message must be less than 2000 characters'
    }

    if (Object.keys(errors).length > 0) {
      return HttpResponse.json(
        { success: false, error: 'Validation failed', errors },
        { status: 400 }
      )
    }

    return HttpResponse.json({ success: true, message: 'Message sent successfully' })
  }),
]

// ============================================
// Analytics Handlers
// ============================================
export const analyticsHandlers = [
  // POST /api/analytics/pageview
  http.post(`${baseUrl}/api/analytics/pageview`, async ({ request }) => {
    const clientIp = request.headers.get('x-forwarded-for') || 'unknown'
    
    // Rate limit check
    if (!checkRateLimit(`pageview_${clientIp}`, 20)) {
      return HttpResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    const body = await request.json() as { path?: string; type?: string }

    if (!body.path && body.type !== 'content_view') {
      return HttpResponse.json({ error: 'Missing path' }, { status: 400 })
    }

    return HttpResponse.json({ success: true })
  }),
]

// ============================================
// Admin CRUD Handlers
// ============================================
export const adminHandlers = [
  // Generic admin route protection
  http.all(`${baseUrl}/api/admin/*`, ({ request, cookies }) => {
    if (!cookies.__session) {
      return HttpResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    // Let other handlers process if authenticated
    return undefined
  }),
]

// ============================================
// Export All Handlers
// ============================================
export const handlers = [
  ...authHandlers,
  ...downloadHandlers,
  ...contactHandlers,
  ...analyticsHandlers,
  ...adminHandlers,
]
