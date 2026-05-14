/**
 * Integration Tests for Auth API Routes
 * 
 * Tests session creation, verification, and logout
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST as sessionPost, GET as sessionGet } from '@/app/api/auth/session/route'
import { POST as logoutPost } from '@/app/api/auth/logout/route'
import { clearAllCollections, seedDocument } from '@/tests/mocks/firebase-admin'
import { NextRequest } from 'next/server'

// Mock next/headers
const mockCookies = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
}

vi.mock('next/headers', () => ({
  cookies: vi.fn(() => mockCookies),
}))

// ============================================
// POST /api/auth/session
// ============================================
describe('POST /api/auth/session', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAllCollections()
    
    // Seed a valid admin user
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'test@example.com',
      displayName: 'Test User',
      role: 'admin',
      isActive: true,
    })
  })

  it('should create session for valid ID token', async () => {
    const request = new NextRequest('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'valid-id-token' }),
    })

    const response = await sessionPost(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.success).toBe(true)
    expect(data.user).toBeDefined()
    expect(data.user.email).toBe('test@example.com')
    expect(data.user.role).toBe('admin')
  })

  it('should set session cookie', async () => {
    const request = new NextRequest('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'valid-id-token' }),
    })

    await sessionPost(request)

    expect(mockCookies.set).toHaveBeenCalledWith(
      '__session',
      expect.any(String),
      expect.objectContaining({
        httpOnly: true,
        path: '/',
      })
    )
  })

  it('should return 400 for missing ID token', async () => {
    const request = new NextRequest('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })

    const response = await sessionPost(request)

    expect(response.status).toBe(400)
    const data = await response.json()
    expect(data.error).toContain('ID token is required')
  })

  it('should return 403 for unauthorized user', async () => {
    // Clear the admin user
    clearAllCollections()
    
    const request = new NextRequest('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'valid-but-no-admin-user' }),
    })

    const response = await sessionPost(request)

    expect(response.status).toBe(403)
  })

  it('should return 403 for inactive user', async () => {
    clearAllCollections()
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'inactive@example.com',
      role: 'admin',
      isActive: false,
    })
    
    const request = new NextRequest('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'valid-token' }),
    })

    const response = await sessionPost(request)

    expect(response.status).toBe(403)
  })

  it('should create audit log on successful login', async () => {
    const request = new NextRequest('http://localhost/api/auth/session', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-forwarded-for': '192.168.1.1',
      },
      body: JSON.stringify({ idToken: 'valid-id-token' }),
    })

    await sessionPost(request)

    const { getCollection } = await import('@/tests/mocks/firebase-admin')
    const auditLogs = getCollection('auditLogs')
    expect(auditLogs.size).toBeGreaterThan(0)
    
    const logEntry = Array.from(auditLogs.values())[0]
    expect(logEntry.action).toBe('login')
  })
})

// ============================================
// GET /api/auth/session
// ============================================
describe('GET /api/auth/session', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAllCollections()
  })

  it('should return user for valid session', async () => {
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'test@example.com',
      displayName: 'Test User',
      role: 'editor',
      isActive: true,
    })
    
    mockCookies.get.mockReturnValue({ value: 'mock_session_valid_12345' })

    const response = await sessionGet()
    const data = await response.json()

    expect(data.user).toBeDefined()
    expect(data.user.email).toBe('test@example.com')
    expect(data.user.role).toBe('editor')
  })

  it('should return null user for missing session', async () => {
    mockCookies.get.mockReturnValue(undefined)

    const response = await sessionGet()
    const data = await response.json()

    expect(data.user).toBeNull()
  })

  it('should return null user for invalid session', async () => {
    mockCookies.get.mockReturnValue({ value: 'invalid-session-cookie' })

    const response = await sessionGet()
    const data = await response.json()

    expect(data.user).toBeNull()
  })
})

// ============================================
// POST /api/auth/logout
// ============================================
describe('POST /api/auth/logout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAllCollections()
  })

  it('should clear session cookie', async () => {
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'test@example.com',
      role: 'admin',
      isActive: true,
    })
    mockCookies.get.mockReturnValue({ value: 'mock_session_valid_12345' })

    const request = new NextRequest('http://localhost/api/auth/logout', {
      method: 'POST',
    })

    const response = await logoutPost(request)
    const data = await response.json()

    expect(data.success).toBe(true)
    expect(mockCookies.delete).toHaveBeenCalledWith('__session')
  })

  it('should create audit log on logout', async () => {
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'test@example.com',
      role: 'admin',
      isActive: true,
    })
    mockCookies.get.mockReturnValue({ value: 'mock_session_valid_12345' })

    const request = new NextRequest('http://localhost/api/auth/logout', {
      method: 'POST',
      headers: { 'x-forwarded-for': '192.168.1.1' },
    })

    await logoutPost(request)

    const { getCollection } = await import('@/tests/mocks/firebase-admin')
    const auditLogs = getCollection('auditLogs')
    
    const logoutLog = Array.from(auditLogs.values()).find(log => log.action === 'logout')
    expect(logoutLog).toBeDefined()
  })

  it('should succeed even without session', async () => {
    mockCookies.get.mockReturnValue(undefined)

    const request = new NextRequest('http://localhost/api/auth/logout', {
      method: 'POST',
    })

    const response = await logoutPost(request)
    const data = await response.json()

    expect(data.success).toBe(true)
  })
})
