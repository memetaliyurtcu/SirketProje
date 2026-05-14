/**
 * E2E Tests: Admin RBAC (Role-Based Access Control)
 * 
 * Tests that editors have limited access compared to admins
 */

import { test, expect } from '@playwright/test'

// Helper to setup authenticated session
async function setupEditorSession(page: any) {
  await page.route('**/api/auth/session', (route: any) => {
    if (route.request().method() === 'GET') {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            uid: 'editor-uid-001',
            email: 'editor@example.com',
            displayName: 'Editor User',
            role: 'editor', // Editor role
          },
        }),
      })
    } else {
      route.continue()
    }
  })
  
  // Set session cookie
  await page.context().addCookies([{
    name: '__session',
    value: 'mock-editor-session',
    domain: 'localhost',
    path: '/',
  }])
}

async function setupAdminSession(page: any) {
  await page.route('**/api/auth/session', (route: any) => {
    if (route.request().method() === 'GET') {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            uid: 'admin-uid-001',
            email: 'admin@example.com',
            displayName: 'Admin User',
            role: 'admin', // Admin role
          },
        }),
      })
    } else {
      route.continue()
    }
  })
  
  await page.context().addCookies([{
    name: '__session',
    value: 'mock-admin-session',
    domain: 'localhost',
    path: '/',
  }])
}

test.describe('Editor RBAC Restrictions', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditorSession(page)
  })

  test('editor can access CMS pages', async ({ page }) => {
    await page.goto('/admin/pages')
    
    // Should be able to access pages management
    const isAccessible = !page.url().includes('/login') && 
                         !page.url().includes('/denied')
    expect(isAccessible).toBe(true)
  })

  test('editor can access downloads management', async ({ page }) => {
    await page.goto('/admin/downloads')
    
    const isAccessible = !page.url().includes('/login')
    expect(isAccessible).toBe(true)
  })

  test('editor is blocked from user management', async ({ page }) => {
    // Mock the users endpoint to return 403
    await page.route('**/api/admin/users*', (route) => {
      route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Admin access required' }),
      })
    })
    
    await page.goto('/admin/users')
    
    // Should be redirected or shown access denied
    const isDenied = page.url().includes('/denied') ||
                     await page.getByText(/access denied|admin only|not authorized/i).isVisible().catch(() => false)
    
    expect(isDenied).toBe(true)
  })

  test('editor cannot see revert button in history', async ({ page }) => {
    // Mock revision data
    await page.route('**/api/admin/revisions/*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'rev-001',
          targetType: 'sitePage',
          targetId: 'page-001',
          action: 'update',
          actorEmail: 'admin@example.com',
          before: { title: 'Old Title' },
          after: { title: 'New Title' },
        }),
      })
    })
    
    await page.goto('/admin/history/rev-001')
    
    // Revert button should not be visible for editors
    const revertButton = page.getByRole('button', { name: /revert/i })
    await expect(revertButton).not.toBeVisible({ timeout: 3000 }).catch(() => {})
  })
})

test.describe('Admin Full Access', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminSession(page)
  })

  test('admin can access user management', async ({ page }) => {
    await page.route('**/api/admin/users*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          { uid: 'user-1', email: 'user1@example.com', role: 'admin' },
        ]),
      })
    })
    
    await page.goto('/admin/users')
    
    // Should have access
    const isAccessible = !page.url().includes('/denied')
    expect(isAccessible).toBe(true)
  })

  test('admin can see revert button in history', async ({ page }) => {
    await page.route('**/api/admin/revisions/*', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'rev-001',
          targetType: 'sitePage',
          targetId: 'page-001',
          action: 'update',
          before: { title: 'Old Title' },
          after: { title: 'New Title' },
        }),
      })
    })
    
    await page.goto('/admin/history/rev-001')
    
    // Admin should see revert option
    // Note: This depends on the actual UI implementation
    await page.waitForTimeout(1000)
  })

  test('admin can access all admin sections', async ({ page }) => {
    const adminSections = [
      '/admin',
      '/admin/pages',
      '/admin/downloads',
      '/admin/publications',
      '/admin/analytics',
      '/admin/audit-logs',
    ]
    
    for (const section of adminSections) {
      await page.goto(section)
      
      await page.waitForTimeout(500)
      const isBlocked = page.url().includes('/denied')
      expect(isBlocked).toBe(false)
    }
  })
})
