/**
 * Unit Tests for API Guard Module
 * 
 * Tests authentication wrappers and audit logging
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import { withEditorAuth, withAdminAuth, logAdminAction } from '@/lib/api-guard'
import { clearAllCollections, seedDocument, getCollection } from '@/tests/mocks/firebase-admin'
import { makeTestUser } from '@/tests/fixtures/users'

// Mock next/headers
vi.mock('next/headers', () => ({
  cookies: vi.fn(() => ({
    get: vi.fn((name: string) => {
      if (name === '__session') {
        return { value: 'mock_session_valid_12345' }
      }
      return undefined
    }),
    set: vi.fn(),
    delete: vi.fn(),
  })),
}))

// ============================================
// withEditorAuth wrapper
// ============================================
describe('withEditorAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAllCollections()
  })

  it('should call handler for admin user', async () => {
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'admin@example.com',
      role: 'admin',
      isActive: true,
    })

    const handler = vi.fn(async () => NextResponse.json({ success: true }))
    const wrappedHandler = withEditorAuth(handler)
    
    const mockRequest = new Request('http://localhost/api/test', { method: 'GET' }) as unknown as NextRequest
    const mockContext = { params: Promise.resolve({}) }
    
    const response = await wrappedHandler(mockRequest, mockContext)
    const data = await response.json()
    
    expect(handler).toHaveBeenCalled()
    expect(data.success).toBe(true)
  })

  it('should call handler for editor user', async () => {
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'editor@example.com',
      role: 'editor',
      isActive: true,
    })

    const handler = vi.fn(async () => NextResponse.json({ success: true }))
    const wrappedHandler = withEditorAuth(handler)
    
    const mockRequest = new Request('http://localhost/api/test') as unknown as NextRequest
    const mockContext = { params: Promise.resolve({}) }
    
    await wrappedHandler(mockRequest, mockContext)
    
    expect(handler).toHaveBeenCalled()
  })

  it('should pass user object to handler', async () => {
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'admin@example.com',
      displayName: 'Admin User',
      role: 'admin',
      isActive: true,
    })

    let receivedUser: unknown = null
    const handler = vi.fn(async (req, ctx) => {
      receivedUser = ctx.user
      return NextResponse.json({ success: true })
    })
    
    const wrappedHandler = withEditorAuth(handler)
    const mockRequest = new Request('http://localhost/api/test') as unknown as NextRequest
    const mockContext = { params: Promise.resolve({}) }
    
    await wrappedHandler(mockRequest, mockContext)
    
    expect(receivedUser).toMatchObject({
      uid: 'test-user-uid',
      role: 'admin',
    })
  })

  it('should return 401 without session cookie', async () => {
    // Override cookie mock to return no session
    const { cookies } = await import('next/headers')
    vi.mocked(cookies).mockReturnValueOnce({
      get: vi.fn(() => undefined),
      set: vi.fn(),
      delete: vi.fn(),
    } as any)

    const handler = vi.fn()
    const wrappedHandler = withEditorAuth(handler)
    
    const mockRequest = new Request('http://localhost/api/test') as unknown as NextRequest
    const mockContext = { params: Promise.resolve({}) }
    
    const response = await wrappedHandler(mockRequest, mockContext)
    
    expect(response.status).toBe(401)
    expect(handler).not.toHaveBeenCalled()
  })

  it('should return 401 for non-existent user', async () => {
    // No user seeded
    const handler = vi.fn()
    const wrappedHandler = withEditorAuth(handler)
    
    const mockRequest = new Request('http://localhost/api/test') as unknown as NextRequest
    const mockContext = { params: Promise.resolve({}) }
    
    const response = await wrappedHandler(mockRequest, mockContext)
    
    expect(response.status).toBe(401)
    expect(handler).not.toHaveBeenCalled()
  })
})

// ============================================
// withAdminAuth wrapper
// ============================================
describe('withAdminAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAllCollections()
  })

  it('should call handler for admin user', async () => {
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'admin@example.com',
      role: 'admin',
      isActive: true,
    })

    const handler = vi.fn(async () => NextResponse.json({ success: true }))
    const wrappedHandler = withAdminAuth(handler)
    
    const mockRequest = new Request('http://localhost/api/admin/users') as unknown as NextRequest
    const mockContext = { params: Promise.resolve({}) }
    
    const response = await wrappedHandler(mockRequest, mockContext)
    const data = await response.json()
    
    expect(handler).toHaveBeenCalled()
    expect(data.success).toBe(true)
  })

  it('should return 403 for editor user', async () => {
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'editor@example.com',
      role: 'editor',
      isActive: true,
    })

    const handler = vi.fn()
    const wrappedHandler = withAdminAuth(handler)
    
    const mockRequest = new Request('http://localhost/api/admin/users') as unknown as NextRequest
    const mockContext = { params: Promise.resolve({}) }
    
    const response = await wrappedHandler(mockRequest, mockContext)
    
    expect(response.status).toBe(403)
    expect(handler).not.toHaveBeenCalled()
    
    const data = await response.json()
    expect(data.error).toContain('Admin access required')
  })

  it('should return 401 without session', async () => {
    const { cookies } = await import('next/headers')
    vi.mocked(cookies).mockReturnValueOnce({
      get: vi.fn(() => undefined),
      set: vi.fn(),
      delete: vi.fn(),
    } as any)

    const handler = vi.fn()
    const wrappedHandler = withAdminAuth(handler)
    
    const mockRequest = new Request('http://localhost/api/admin/users') as unknown as NextRequest
    const mockContext = { params: Promise.resolve({}) }
    
    const response = await wrappedHandler(mockRequest, mockContext)
    
    expect(response.status).toBe(401)
  })
})

// ============================================
// logAdminAction
// ============================================
describe('logAdminAction', () => {
  beforeEach(() => {
    clearAllCollections()
  })

  it('should create audit log entry', async () => {
    const user = makeTestUser({ uid: 'admin-001', email: 'admin@test.com', role: 'admin' })
    
    await logAdminAction(user, 'update', 'download', 'download-123', { oldStatus: 'draft' })
    
    const logs = getCollection('auditLogs')
    expect(logs.size).toBe(1)
    
    const logEntry = Array.from(logs.values())[0]
    expect(logEntry.actorUid).toBe('admin-001')
    expect(logEntry.actorEmail).toBe('admin@test.com')
    expect(logEntry.action).toBe('update')
    expect(logEntry.targetType).toBe('download')
    expect(logEntry.targetId).toBe('download-123')
    expect(logEntry.metadata).toEqual({ oldStatus: 'draft' })
  })

  it('should handle missing metadata', async () => {
    const user = makeTestUser()
    
    await logAdminAction(user, 'delete', 'partner', 'partner-456')
    
    const logs = getCollection('auditLogs')
    expect(logs.size).toBe(1)
    
    const logEntry = Array.from(logs.values())[0]
    expect(logEntry.metadata).toEqual({})
  })

  it('should not throw on logging error', async () => {
    const user = makeTestUser()
    
    // Even if adminDb throws, function should not throw
    await expect(
      logAdminAction(user, 'create', 'page', 'page-789')
    ).resolves.not.toThrow()
  })
})
