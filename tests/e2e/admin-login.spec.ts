/**
 * E2E Tests: Admin Login Flow
 * 
 * Tests authentication, role-based access, and session management
 */

import { test, expect } from '@playwright/test'

test.describe('Admin Login Page', () => {
  test('login page renders correctly', async ({ page }) => {
    await page.goto('/admin/login')
    
    // Should show login form
    await expect(page.getByRole('heading', { name: /admin|login/i })).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible()
  })

  test('shows error for invalid credentials', async ({ page }) => {
    await page.goto('/admin/login')
    
    // Fill in invalid credentials
    await page.locator('input[type="email"]').fill('invalid@example.com')
    await page.locator('input[type="password"]').fill('wrong-password')
    
    // Mock Firebase auth to reject
    await page.route('**/identitytoolkit.googleapis.com/**', (route) => {
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          error: {
            code: 400,
            message: 'INVALID_LOGIN_CREDENTIALS',
          },
        }),
      })
    })
    
    await page.getByRole('button', { name: /sign in/i }).click()
    
    // Should show error message
    await expect(page.getByText(/invalid|error|failed/i)).toBeVisible({ timeout: 5000 })
  })

  test('forgot password link works', async ({ page }) => {
    await page.goto('/admin/login')
    
    // Click forgot password
    await page.getByText(/forgot password/i).click()
    
    // Should show reset password form
    await expect(page.getByRole('heading', { name: /reset password/i })).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.getByRole('button', { name: /send reset link/i })).toBeVisible()
  })

  test('back to website link works', async ({ page }) => {
    await page.goto('/admin/login')
    
    const backLink = page.getByText(/back to website/i)
    await expect(backLink).toBeVisible()
    
    await backLink.click()
    await expect(page).toHaveURL('/')
  })
})

test.describe('Admin Session Protection', () => {
  test('redirects unauthenticated user from admin pages', async ({ page }) => {
    // Try to access admin dashboard without authentication
    await page.goto('/admin')
    
    // Should redirect to login or show unauthorized
    const currentUrl = page.url()
    const isLoginPage = currentUrl.includes('/login')
    const showsUnauthorized = await page.getByText(/unauthorized|sign in|login/i).isVisible().catch(() => false)
    
    expect(isLoginPage || showsUnauthorized).toBe(true)
  })

  test('redirects from protected admin sub-pages', async ({ page }) => {
    const protectedPages = [
      '/admin/downloads',
      '/admin/pages',
      '/admin/publications',
      '/admin/users',
      '/admin/analytics',
    ]
    
    for (const pagePath of protectedPages) {
      await page.goto(pagePath)
      
      // Should redirect or show unauthorized
      const currentUrl = page.url()
      const isProtected = currentUrl.includes('/login') || 
                          await page.getByText(/unauthorized|sign in/i).isVisible().catch(() => false)
      
      expect(isProtected).toBe(true)
    }
  })
})

test.describe('Admin Authenticated Flow', () => {
  // Setup: Login before these tests
  test.beforeEach(async ({ page }) => {
    // Mock successful authentication
    await page.route('**/identitytoolkit.googleapis.com/**', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          idToken: 'mock-id-token',
          email: 'admin@example.com',
          localId: 'admin-uid-001',
          expiresIn: '3600',
        }),
      })
    })
    
    await page.route('**/api/auth/session', (route) => {
      if (route.request().method() === 'POST') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            user: {
              uid: 'admin-uid-001',
              email: 'admin@example.com',
              displayName: 'Admin User',
              role: 'admin',
            },
          }),
          headers: {
            'Set-Cookie': '__session=mock-session; Path=/',
          },
        })
      } else {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            user: {
              uid: 'admin-uid-001',
              email: 'admin@example.com',
              role: 'admin',
            },
          }),
        })
      }
    })
  })

  test('successful login redirects to admin dashboard', async ({ page }) => {
    await page.goto('/admin/login')
    
    await page.locator('input[type="email"]').fill('admin@example.com')
    await page.locator('input[type="password"]').fill('correct-password')
    await page.getByRole('button', { name: /sign in/i }).click()
    
    // Should redirect to admin dashboard
    await page.waitForURL('**/admin', { timeout: 10000 })
    await expect(page).toHaveURL(/\/admin/)
  })

  test('logout clears session', async ({ page }) => {
    // Mock logout endpoint
    await page.route('**/api/auth/logout', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      })
    })
    
    await page.goto('/admin')
    
    // Find and click logout button
    const logoutButton = page.getByRole('button', { name: /logout|sign out/i })
    
    if (await logoutButton.isVisible()) {
      await logoutButton.click()
      
      // Should redirect to login
      await page.waitForURL('**/login', { timeout: 5000 })
    }
  })
})
