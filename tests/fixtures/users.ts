/**
 * User Test Fixtures
 * 
 * Factory functions for creating test users with different roles and states
 */

import type { SessionUser } from '@/lib/session'
import type { AdminUser, UserRole } from '@/lib/types'

// ============================================
// makeTestUser Factory
// ============================================
export interface TestUserOptions {
  role?: UserRole
  isActive?: boolean
  uid?: string
  email?: string
  displayName?: string
}

export function makeTestUser(options: TestUserOptions = {}): SessionUser {
  const {
    role = 'admin',
    isActive = true,
    uid = `test-uid-${Date.now()}`,
    email = 'test@example.com',
    displayName = 'Test User',
  } = options

  return {
    uid,
    email,
    displayName,
    role,
    isActive,
  }
}

// ============================================
// Preset Users
// ============================================
export const testUsers = {
  admin: makeTestUser({
    uid: 'admin-uid-001',
    email: 'admin@example.com',
    displayName: 'Admin User',
    role: 'admin',
    isActive: true,
  }),

  editor: makeTestUser({
    uid: 'editor-uid-001', 
    email: 'editor@example.com',
    displayName: 'Editor User',
    role: 'editor',
    isActive: true,
  }),

  inactiveAdmin: makeTestUser({
    uid: 'inactive-admin-001',
    email: 'inactive-admin@example.com',
    displayName: 'Inactive Admin',
    role: 'admin',
    isActive: false,
  }),

  inactiveEditor: makeTestUser({
    uid: 'inactive-editor-001',
    email: 'inactive-editor@example.com',
    displayName: 'Inactive Editor',
    role: 'editor',
    isActive: false,
  }),
}

// ============================================
// Full AdminUser Records (for Firestore seeding)
// ============================================
export function makeAdminUserRecord(options: TestUserOptions = {}): AdminUser {
  const user = makeTestUser(options)
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    isActive: user.isActive,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15'),
  }
}
