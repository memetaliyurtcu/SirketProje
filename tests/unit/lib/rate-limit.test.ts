/**
 * Unit Tests for Rate Limit Module
 * 
 * Tests rate limiting logic and bot detection
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { rateLimit, getClientIPHash, isBot } from '@/lib/rate-limit'
import type { NextRequest } from 'next/server'

// ============================================
// rateLimit function
// ============================================
describe('rateLimit', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should allow first request', () => {
    const result = rateLimit('test-key-1', { windowMs: 60000, maxRequests: 5 })
    
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(4)
  })

  it('should decrement remaining count on each request', () => {
    const key = 'test-key-2'
    const config = { windowMs: 60000, maxRequests: 5 }
    
    const result1 = rateLimit(key, config)
    expect(result1.remaining).toBe(4)
    
    const result2 = rateLimit(key, config)
    expect(result2.remaining).toBe(3)
    
    const result3 = rateLimit(key, config)
    expect(result3.remaining).toBe(2)
  })

  it('should block when limit exceeded', () => {
    const key = 'test-key-3'
    const config = { windowMs: 60000, maxRequests: 3 }
    
    // Use up all requests
    rateLimit(key, config) // 1
    rateLimit(key, config) // 2
    rateLimit(key, config) // 3
    
    // 4th should be blocked
    const result = rateLimit(key, config)
    expect(result.allowed).toBe(false)
    expect(result.remaining).toBe(0)
  })

  it('should reset after window expires', () => {
    const key = 'test-key-4'
    const config = { windowMs: 60000, maxRequests: 3 }
    
    // Use up all requests
    rateLimit(key, config)
    rateLimit(key, config)
    rateLimit(key, config)
    
    // Advance time past window
    vi.advanceTimersByTime(61000)
    
    // Should be allowed again
    const result = rateLimit(key, config)
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(2)
  })

  it('should use default config when not provided', () => {
    const result = rateLimit('test-key-5')
    expect(result.allowed).toBe(true)
    // Default is 10 requests per minute
    expect(result.remaining).toBe(9)
  })

  it('should track different keys independently', () => {
    const config = { windowMs: 60000, maxRequests: 2 }
    
    // Use up key-a
    rateLimit('key-a', config)
    rateLimit('key-a', config)
    
    // key-a should be blocked
    expect(rateLimit('key-a', config).allowed).toBe(false)
    
    // key-b should still be allowed
    expect(rateLimit('key-b', config).allowed).toBe(true)
  })

  it('should return reset time', () => {
    vi.setSystemTime(new Date('2024-01-15T10:00:00.000Z'))
    
    const result = rateLimit('test-key-6', { windowMs: 60000, maxRequests: 5 })
    
    expect(result.resetTime).toBeGreaterThan(Date.now())
    expect(result.resetTime).toBeLessThanOrEqual(Date.now() + 60000)
  })
})

// ============================================
// getClientIPHash function
// ============================================
describe('getClientIPHash', () => {
  it('should hash IP from x-forwarded-for header', () => {
    const mockRequest = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-forwarded-for') return '192.168.1.100, 10.0.0.1'
          return null
        }),
      },
    } as unknown as NextRequest

    const hash = getClientIPHash(mockRequest)
    
    expect(hash).toBeDefined()
    expect(hash.length).toBe(16) // Truncated to 16 chars
    expect(/^[a-f0-9]+$/.test(hash)).toBe(true)
  })

  it('should return consistent hash for same IP', () => {
    const mockRequest1 = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-forwarded-for') return '192.168.1.100'
          return null
        }),
      },
    } as unknown as NextRequest

    const mockRequest2 = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-forwarded-for') return '192.168.1.100'
          return null
        }),
      },
    } as unknown as NextRequest

    expect(getClientIPHash(mockRequest1)).toBe(getClientIPHash(mockRequest2))
  })

  it('should return different hash for different IPs', () => {
    const mockRequest1 = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-forwarded-for') return '192.168.1.100'
          return null
        }),
      },
    } as unknown as NextRequest

    const mockRequest2 = {
      headers: {
        get: vi.fn((name: string) => {
          if (name === 'x-forwarded-for') return '192.168.1.101'
          return null
        }),
      },
    } as unknown as NextRequest

    expect(getClientIPHash(mockRequest1)).not.toBe(getClientIPHash(mockRequest2))
  })

  it('should handle missing header gracefully', () => {
    const mockRequest = {
      headers: {
        get: vi.fn(() => null),
      },
    } as unknown as NextRequest

    const hash = getClientIPHash(mockRequest)
    
    expect(hash).toBeDefined()
    expect(hash.length).toBe(16)
  })
})

// ============================================
// isBot function
// ============================================
describe('isBot', () => {
  const createMockRequest = (userAgent: string): NextRequest => ({
    headers: {
      get: vi.fn((name: string) => {
        if (name === 'user-agent') return userAgent
        return null
      }),
    },
  } as unknown as NextRequest)

  it('should detect common bot patterns', () => {
    const botAgents = [
      'Googlebot/2.1 (+http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'curl/7.68.0',
      'Wget/1.20.3',
      'python-requests/2.25.1',
      'Java/1.8.0_275',
      'Go-http-client/1.1',
      'Spider Bot',
      'Crawler Agent',
      'libwww-perl/6.52',
    ]

    for (const agent of botAgents) {
      expect(isBot(createMockRequest(agent))).toBe(true)
    }
  })

  it('should not flag normal browsers', () => {
    const browserAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.1 Safari/605.1.15',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:89.0) Gecko/20100101 Firefox/89.0',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 14_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
    ]

    for (const agent of browserAgents) {
      expect(isBot(createMockRequest(agent))).toBe(false)
    }
  })

  it('should handle empty user agent', () => {
    const mockRequest = {
      headers: {
        get: vi.fn(() => null),
      },
    } as unknown as NextRequest

    expect(isBot(mockRequest)).toBe(false)
  })

  it('should be case insensitive', () => {
    expect(isBot(createMockRequest('GOOGLEBOT'))).toBe(true)
    expect(isBot(createMockRequest('CuRl/7.0'))).toBe(true)
  })
})
