/**
 * Firebase Client SDK Mock
 * 
 * Mocks for client-side Firebase Auth operations
 */

import { vi } from 'vitest'

// ============================================
// Mock User Object
// ============================================
export interface MockUser {
  uid: string
  email: string | null
  displayName: string | null
  emailVerified: boolean
  getIdToken: () => Promise<string>
}

let currentUser: MockUser | null = null

export function setMockUser(user: MockUser | null) {
  currentUser = user
}

export function createMockUser(overrides: Partial<MockUser> = {}): MockUser {
  return {
    uid: 'test-user-uid',
    email: 'test@example.com',
    displayName: 'Test User',
    emailVerified: true,
    getIdToken: vi.fn(async () => 'mock-id-token-12345'),
    ...overrides,
  }
}

// ============================================
// Mock Auth Object
// ============================================
export const auth = {
  currentUser,
  onAuthStateChanged: vi.fn((callback: (user: MockUser | null) => void) => {
    callback(currentUser)
    return () => {} // Unsubscribe function
  }),
  signOut: vi.fn(async () => {
    currentUser = null
  }),
}

// ============================================
// Mock Auth Functions
// ============================================
export const signInWithEmailAndPassword = vi.fn(
  async (auth: unknown, email: string, password: string) => {
    // Simulate invalid credentials
    if (password === 'wrong-password') {
      const error = new Error('Invalid credentials') as Error & { code: string }
      error.code = 'auth/invalid-credential'
      throw error
    }

    // Simulate disabled user
    if (email === 'disabled@example.com') {
      const error = new Error('User disabled') as Error & { code: string }
      error.code = 'auth/user-disabled'
      throw error
    }

    // Simulate rate limiting
    if (email === 'ratelimited@example.com') {
      const error = new Error('Too many requests') as Error & { code: string }
      error.code = 'auth/too-many-requests'
      throw error
    }

    const user = createMockUser({ email })
    currentUser = user
    return { user }
  }
)

export const sendPasswordResetEmail = vi.fn(async (auth: unknown, email: string) => {
  if (email === 'notfound@example.com') {
    const error = new Error('User not found') as Error & { code: string }
    error.code = 'auth/user-not-found'
    throw error
  }
  return
})

export const createUserWithEmailAndPassword = vi.fn(
  async (auth: unknown, email: string, password: string) => {
    const user = createMockUser({ email })
    currentUser = user
    return { user }
  }
)

// ============================================
// Reset Function for Tests
// ============================================
export function resetAuthMocks() {
  currentUser = null
  signInWithEmailAndPassword.mockClear()
  sendPasswordResetEmail.mockClear()
  createUserWithEmailAndPassword.mockClear()
  auth.onAuthStateChanged.mockClear()
  auth.signOut.mockClear()
}
