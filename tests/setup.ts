/**
 * Global Test Setup for Vitest
 * 
 * - Mocks Firebase Admin SDK
 * - Mocks Firebase Client SDK  
 * - Sets up MSW for API mocking
 * - Configures jest-dom matchers
 */

import '@testing-library/jest-dom'
import { vi, beforeAll, afterEach, afterAll, beforeEach } from 'vitest'

// ============================================
// Mock Firebase Admin SDK
// ============================================
vi.mock('@/lib/admin', async () => {
  const mock = await import('@/tests/mocks/firebase-admin')
  return mock
})

// ============================================
// Mock Firebase Client SDK
// ============================================
vi.mock('@/lib/client', async () => {
  const mock = await import('@/tests/mocks/firebase-client')
  return mock
})

// ============================================
// Mock next/headers for server components
// ============================================
vi.mock('next/headers', () => ({
  cookies: vi.fn(() => ({
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  })),
  headers: vi.fn(() => new Map()),
}))

// ============================================
// MSW Server Setup (conditionally loaded)
// ============================================
let server: ReturnType<typeof import('msw/node')['setupServer']> | null = null

beforeAll(async () => {
  try {
    const { server: mswServer } = await import('@/tests/mocks/server')
    server = mswServer
    server.listen({ onUnhandledRequest: 'warn' })
  } catch {
    // MSW not available, skip
  }
})

afterEach(() => {
  server?.resetHandlers()
})

afterAll(() => {
  server?.close()
})

// ============================================
// Fake Timers Setup (optional per-test)
// ============================================
export function useFakeTimers() {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-15T10:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })
}

// ============================================
// Console Error Tracking
// ============================================
const originalError = console.error
beforeAll(() => {
  console.error = (...args: unknown[]) => {
    // Suppress known React/Next warnings in tests
    const message = args[0]?.toString() || ''
    if (
      message.includes('Warning: ReactDOM.render') ||
      message.includes('act(...)') ||
      message.includes('Warning: An update to')
    ) {
      return
    }
    originalError.apply(console, args)
  }
})

afterAll(() => {
  console.error = originalError
})
