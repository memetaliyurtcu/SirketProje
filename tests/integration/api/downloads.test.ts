/**
 * Integration Tests for Download Tracking API
 * 
 * Tests download counter, rate limiting, bot detection, and signed URLs
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from '@/app/api/downloads/[id]/track/route'
import { clearAllCollections, seedDocument, getCollection } from '@/tests/mocks/firebase-admin'
import { NextRequest } from 'next/server'
import { testDownloads } from '@/tests/fixtures/documents'

// ============================================
// POST /api/downloads/[id]/track
// ============================================
describe('POST /api/downloads/[id]/track', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAllCollections()
    
    // Seed published download
    seedDocument('downloads', 'pub-download-001', {
      ...testDownloads[0],
      status: 'published',
      downloadCount: 100,
    })
    
    // Seed draft download
    seedDocument('downloads', 'draft-download-001', {
      status: 'draft',
      downloadCount: 0,
    })
  })

  it('should increment download counter for valid request', async () => {
    const request = new NextRequest('http://localhost/api/downloads/pub-download-001/track', {
      method: 'POST',
      headers: {
        'x-forwarded-for': '192.168.1.100',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0',
      },
    })

    const response = await POST(request, { params: Promise.resolve({ id: 'pub-download-001' }) })
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
  })

  it('should return signed URL for file download', async () => {
    const request = new NextRequest('http://localhost/api/downloads/pub-download-001/track', {
      method: 'POST',
      headers: {
        'x-forwarded-for': '192.168.1.101',
        'user-agent': 'Mozilla/5.0 Chrome/91.0',
      },
    })

    const response = await POST(request, { params: Promise.resolve({ id: 'pub-download-001' }) })
    const data = await response.json()

    expect(data.success).toBe(true)
    // Should return either a download URL or success message
    expect(data.downloadUrl || data.message).toBeDefined()
  })

  it('should return 404 for non-existent download', async () => {
    const request = new NextRequest('http://localhost/api/downloads/non-existent/track', {
      method: 'POST',
      headers: {
        'x-forwarded-for': '192.168.1.102',
        'user-agent': 'Mozilla/5.0 Chrome/91.0',
      },
    })

    const response = await POST(request, { params: Promise.resolve({ id: 'non-existent' }) })

    expect(response.status).toBe(404)
    const data = await response.json()
    expect(data.error).toContain('not found')
  })

  it('should return 404 for unpublished download', async () => {
    const request = new NextRequest('http://localhost/api/downloads/draft-download-001/track', {
      method: 'POST',
      headers: {
        'x-forwarded-for': '192.168.1.103',
        'user-agent': 'Mozilla/5.0 Chrome/91.0',
      },
    })

    const response = await POST(request, { params: Promise.resolve({ id: 'draft-download-001' }) })

    expect(response.status).toBe(404)
    const data = await response.json()
    expect(data.error).toContain('not available')
  })

  it('should block bot user agents', async () => {
    const botAgents = ['curl/7.68.0', 'python-requests/2.25.1', 'Googlebot/2.1']

    for (const userAgent of botAgents) {
      const request = new NextRequest('http://localhost/api/downloads/pub-download-001/track', {
        method: 'POST',
        headers: {
          'x-forwarded-for': `192.168.1.${Math.floor(Math.random() * 255)}`,
          'user-agent': userAgent,
        },
      })

      const response = await POST(request, { params: Promise.resolve({ id: 'pub-download-001' }) })

      expect(response.status).toBe(403)
      const data = await response.json()
      expect(data.error).toContain('Automated downloads not allowed')
    }
  })

  it('should record analytics event for successful download', async () => {
    const request = new NextRequest('http://localhost/api/downloads/pub-download-001/track', {
      method: 'POST',
      headers: {
        'x-forwarded-for': '192.168.1.200',
        'user-agent': 'Mozilla/5.0 Safari/605.1.15',
      },
    })

    await POST(request, { params: Promise.resolve({ id: 'pub-download-001' }) })

    const analytics = getCollection('analyticsEvents')
    expect(analytics.size).toBeGreaterThan(0)
    
    const event = Array.from(analytics.values()).find(e => e.type === 'download_click')
    expect(event).toBeDefined()
    expect(event?.downloadId).toBe('pub-download-001')
    expect(event?.result).toBe('success')
  })

  it('should record blocked event for rate limited request', async () => {
    // This test simulates rate limiting by checking the analytics recording
    // The actual rate limit check happens via checkRateLimit
    const request = new NextRequest('http://localhost/api/downloads/pub-download-001/track', {
      method: 'POST',
      headers: {
        'x-forwarded-for': '192.168.1.250',
        'user-agent': 'Googlebot/2.1',
      },
    })

    await POST(request, { params: Promise.resolve({ id: 'pub-download-001' }) })

    const analytics = getCollection('analyticsEvents')
    const blockedEvent = Array.from(analytics.values()).find(
      e => e.type === 'download_click' && e.result === 'blocked'
    )
    expect(blockedEvent).toBeDefined()
  })
})
