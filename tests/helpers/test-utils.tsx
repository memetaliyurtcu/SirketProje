/**
 * React Testing Library Helper Utilities
 * 
 * Custom render with providers, event helpers, etc.
 */

import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// ============================================
// Mock Providers Wrapper
// ============================================
interface ProvidersProps {
  children: React.ReactNode
}

function AllProviders({ children }: ProvidersProps): ReactElement {
  // Add any necessary providers here (theme, auth context, etc.)
  // For now, just wrap in a fragment
  return <>{children}</>
}

// ============================================
// Custom Render Function
// ============================================
function customRender(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return {
    user: userEvent.setup(),
    ...render(ui, { wrapper: AllProviders, ...options }),
  }
}

// ============================================
// Re-export everything
// ============================================
export * from '@testing-library/react'
export { customRender as render }
export { userEvent }

// ============================================
// Utility Helpers
// ============================================

/**
 * Wait for a condition to be true with timeout
 */
export async function waitFor(
  condition: () => boolean | Promise<boolean>,
  timeout: number = 5000,
  interval: number = 100
): Promise<void> {
  const startTime = Date.now()
  while (Date.now() - startTime < timeout) {
    if (await condition()) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, interval))
  }
  throw new Error(`Timeout waiting for condition after ${timeout}ms`)
}

/**
 * Create a mock NextRequest for API route testing
 */
export function createMockRequest(
  method: string,
  body?: Record<string, unknown>,
  headers?: Record<string, string>
): Request {
  return new Request('http://localhost:3000', {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}

/**
 * Parse JSON response from NextResponse
 */
export async function parseJsonResponse<T>(response: Response): Promise<T> {
  const text = await response.text()
  return JSON.parse(text) as T
}
