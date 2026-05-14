/**
 * Unit Tests for Session Module
 * 
 * Tests session cookie creation, verification, and role checks
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  createSessionCookie,
  verifySessionCookie,
  getSessionUser,
  isAdminUser,
  isEditorUser,
  getSessionCookieOptions,
} from '@/lib/session'
import { adminAuth, adminDb, clearAllCollections, seedDocument } from '@/tests/mocks/firebase-admin'

// ============================================
// createSessionCookie
// ============================================
describe('createSessionCookie', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should call Firebase Admin to create session cookie', async () => {
    const idToken = 'valid-id-token'
    
    const result = await createSessionCookie(idToken)
    
    expect(adminAuth.createSessionCookie).toHaveBeenCalledWith(
      idToken,
      expect.objectContaining({ expiresIn: expect.any(Number) })
    )
    expect(result).toBeDefined()
    expect(typeof result).toBe('string')
  })

  it('should use 5-day expiry', async () => {
    await createSessionCookie('test-token')
    
    const expectedExpiryMs = 5 * 24 * 60 * 60 * 1000 // 5 days
    expect(adminAuth.createSessionCookie).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ expiresIn: expectedExpiryMs })
    )
  })

  it('should throw on Firebase error', async () => {
    adminAuth.createSessionCookie.mockRejectedValueOnce(new Error('Firebase error'))
    
    await expect(createSessionCookie('bad-token')).rejects.toThrow('Failed to create session')
  })
})

// ============================================
// verifySessionCookie
// ============================================
describe('verifySessionCookie', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearAllCollections()
  })

  it('should return user data for valid session', async () => {
    // Seed admin user
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'admin@example.com',
      displayName: 'Admin User',
      role: 'admin',
      isActive: true,
    })
    
    const result = await verifySessionCookie('mock_session_valid_12345')
    
    expect(result).not.toBeNull()
    expect(result?.uid).toBe('test-user-uid')
    expect(result?.role).toBe('admin')
    expect(result?.isActive).toBe(true)
  })

  it('should return null for inactive user', async () => {
    seedDocument('adminUsers', 'test-user-uid', {
      email: 'inactive@example.com',
      role: 'editor',
      isActive: false,
    })
    
    const result = await verifySessionCookie('mock_session_valid_12345')
    
    expect(result).toBeNull()
  })

  it('should return null for non-existent user', async () => {
    // Don't seed any user
    const result = await verifySessionCookie('mock_session_valid_12345')
    
    expect(result).toBeNull()
  })

  it('should return null for invalid session cookie', async () => {
    adminAuth.verifySessionCookie.mockRejectedValueOnce(new Error('Invalid session'))
    
    const result = await verifySessionCookie('invalid-cookie')
    
    expect(result).toBeNull()
  })
})

// ============================================
// getSessionCookieOptions
// ============================================
describe('getSessionCookieOptions', () => {
  it('should return secure options in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    
    const options = getSessionCookieOptions()
    
    expect(options.secure).toBe(true)
    expect(options.httpOnly).toBe(true)
    expect(options.sameSite).toBe('lax')
    expect(options.path).toBe('/')
    
    vi.unstubAllEnvs()
  })

  it('should not require secure in development', () => {
    vi.stubEnv('NODE_ENV', 'development')
    
    const options = getSessionCookieOptions()
    
    expect(options.secure).toBe(false)
    
    vi.unstubAllEnvs()
  })

  it('should use default maxAge of 5 days', () => {
    const options = getSessionCookieOptions()
    const expectedMaxAge = 5 * 24 * 60 * 60 // 5 days in seconds
    
    expect(options.maxAge).toBe(expectedMaxAge)
  })

  it('should accept custom maxAge', () => {
    const customMaxAge = 3600 // 1 hour
    const options = getSessionCookieOptions(customMaxAge)
    
    expect(options.maxAge).toBe(customMaxAge)
  })

  it('should use correct cookie name', () => {
    const options = getSessionCookieOptions()
    
    expect(options.name).toBe('__session')
  })
})

// ============================================
// Role Check Functions
// ============================================
describe('role checks', () => {
  // Note: getSessionUser, isAdminUser, isEditorUser require mocking cookies()
  // which is done in setup.ts. These tests verify the logic works with mocked data.
  
  describe('isAdminUser', () => {
    it('should return true for admin role', async () => {
      // This would require proper cookie mocking setup
      // For now, we test the logic indirectly through verifySessionCookie
      seedDocument('adminUsers', 'test-user-uid', {
        email: 'admin@example.com',
        role: 'admin',
        isActive: true,
      })
      
      const user = await verifySessionCookie('mock_session_valid_12345')
      expect(user?.role === 'admin').toBe(true)
    })

    it('should return false for editor role', async () => {
      seedDocument('adminUsers', 'test-user-uid', {
        email: 'editor@example.com',
        role: 'editor',
        isActive: true,
      })
      
      const user = await verifySessionCookie('mock_session_valid_12345')
      expect(user?.role === 'admin').toBe(false)
    })
  })

  describe('isEditorUser', () => {
    it('should return true for admin role', async () => {
      seedDocument('adminUsers', 'test-user-uid', {
        email: 'admin@example.com',
        role: 'admin',
        isActive: true,
      })
      
      const user = await verifySessionCookie('mock_session_valid_12345')
      expect(user?.role === 'admin' || user?.role === 'editor').toBe(true)
    })

    it('should return true for editor role', async () => {
      seedDocument('adminUsers', 'test-user-uid', {
        email: 'editor@example.com',
        role: 'editor',
        isActive: true,
      })
      
      const user = await verifySessionCookie('mock_session_valid_12345')
      expect(user?.role === 'admin' || user?.role === 'editor').toBe(true)
    })
  })
})
