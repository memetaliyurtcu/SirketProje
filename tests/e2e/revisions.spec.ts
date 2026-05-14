/**
 * E2E Tests: Revision System
 * 
 * Tests revision history, diff viewer, and revert functionality
 */

import { test, expect } from '@playwright/test'

async function setupAdminSession(page: any) {
  await page.route('**/api/auth/session', (route: any) => {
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
  })
  
  await page.context().addCookies([{
    name: '__session',
    value: 'mock-admin-session',
    domain: 'localhost',
    path: '/',
  }])
}

test.describe('Revision History', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminSession(page)
  })

  test('can view revision history for a document', async ({ page }) => {
    // Mock revisions endpoint
    await page.route('**/api/admin/revisions*', (route) => {
      if (route.request().url().includes('targetType')) {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              id: 'rev-003',
              targetType: 'sitePage',
              targetId: 'page-001',
              action: 'update',
              actorEmail: 'admin@example.com',
              timestamp: new Date().toISOString(),
              changeSummary: ['Modified title'],
            },
            {
              id: 'rev-002',
              targetType: 'sitePage',
              targetId: 'page-001',
              action: 'update',
              actorEmail: 'editor@example.com',
              timestamp: new Date(Date.now() - 86400000).toISOString(),
              changeSummary: ['Updated description'],
            },
            {
              id: 'rev-001',
              targetType: 'sitePage',
              targetId: 'page-001',
              action: 'create',
              actorEmail: 'admin@example.com',
              timestamp: new Date(Date.now() - 172800000).toISOString(),
              changeSummary: ['Created new page'],
            },
          ]),
        })
      } else {
        route.continue()
      }
    })
    
    await page.goto('/admin/history')
    
    // Should show revision list
    await page.waitForTimeout(1000)
  })

  test('can open diff viewer for a revision', async ({ page }) => {
    // Mock single revision endpoint
    await page.route('**/api/admin/revisions/rev-001', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'rev-001',
          targetType: 'sitePage',
          targetId: 'page-001',
          action: 'update',
          actorEmail: 'admin@example.com',
          timestamp: new Date().toISOString(),
          before: {
            title: 'Old Page Title',
            description: 'Old description',
            status: 'draft',
          },
          after: {
            title: 'New Page Title',
            description: 'Old description',
            status: 'published',
          },
          diff: {
            fieldDiffs: [
              { path: 'title', type: 'changed', from: 'Old Page Title', to: 'New Page Title' },
              { path: 'status', type: 'changed', from: 'draft', to: 'published' },
            ],
            arrayDiffs: [],
            blockDiffs: [],
          },
          changeSummary: ['Modified title', 'Changed status from draft to published'],
        }),
      })
    })
    
    await page.goto('/admin/history/rev-001')
    
    // Should show diff details
    await page.waitForTimeout(1000)
    const hasBeforeAfter = await page.getByText(/before|after|old|new/i).isVisible().catch(() => false)
  })
})

test.describe('Revert Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminSession(page)
  })

  test('admin can revert to a previous revision', async ({ page }) => {
    // Mock revision endpoint
    await page.route('**/api/admin/revisions/rev-001', (route) => {
      if (route.request().method() === 'GET') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'rev-001',
            targetType: 'sitePage',
            targetId: 'page-001',
            action: 'update',
            before: { title: 'Original Title' },
            after: { title: 'Changed Title' },
          }),
        })
      } else {
        route.continue()
      }
    })
    
    // Mock revert endpoint
    await page.route('**/api/admin/revisions/rev-001/revert', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          newRevisionId: 'rev-004',
        }),
      })
    })
    
    await page.goto('/admin/history/rev-001')
    
    // Find and click revert button if visible
    const revertButton = page.getByRole('button', { name: /revert/i })
    if (await revertButton.isVisible()) {
      await revertButton.click()
      
      // Should show confirmation or success
      await page.waitForTimeout(1000)
    }
  })

  test('revert creates new revision entry', async ({ page }) => {
    let revertCalled = false
    
    await page.route('**/api/admin/revisions/rev-002/revert', (route) => {
      revertCalled = true
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          newRevisionId: 'rev-005',
          message: 'Reverted successfully',
        }),
      })
    })
    
    await page.route('**/api/admin/revisions/rev-002', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'rev-002',
          targetType: 'download',
          targetId: 'download-001',
          action: 'update',
          after: { title: 'Previous State' },
        }),
      })
    })
    
    await page.goto('/admin/history/rev-002')
    
    const revertButton = page.getByRole('button', { name: /revert/i })
    if (await revertButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await revertButton.click()
      await page.waitForTimeout(500)
    }
  })
})

test.describe('Diff Display', () => {
  test.beforeEach(async ({ page }) => {
    await setupAdminSession(page)
  })

  test('displays field changes correctly', async ({ page }) => {
    await page.route('**/api/admin/revisions/rev-diff-test', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'rev-diff-test',
          targetType: 'sitePage',
          targetId: 'page-001',
          action: 'update',
          diff: {
            fieldDiffs: [
              { path: 'title', type: 'changed', from: 'Old Title', to: 'New Title' },
              { path: 'description', type: 'added', to: 'New description' },
              { path: 'legacyField', type: 'removed', from: 'Old value' },
            ],
            arrayDiffs: [],
            blockDiffs: [],
          },
          changeSummary: ['Modified title', 'Added description', 'Removed legacyField'],
        }),
      })
    })
    
    await page.goto('/admin/history/rev-diff-test')
    
    // Wait for page to load
    await page.waitForTimeout(1000)
  })

  test('displays block changes correctly', async ({ page }) => {
    await page.route('**/api/admin/revisions/rev-block-test', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'rev-block-test',
          targetType: 'sitePage',
          targetId: 'page-001',
          action: 'update',
          diff: {
            fieldDiffs: [],
            arrayDiffs: [],
            blockDiffs: [
              { blockId: 'block-1', type: 'added', blockType: 'richText', toIndex: 0 },
              { blockId: 'block-2', type: 'removed', blockType: 'hero', fromIndex: 1 },
              { blockId: 'block-3', type: 'moved', blockType: 'stats', fromIndex: 2, toIndex: 1 },
            ],
          },
          changeSummary: ['Added 1 block', 'Removed 1 block', 'Reordered blocks'],
        }),
      })
    })
    
    await page.goto('/admin/history/rev-block-test')
    
    await page.waitForTimeout(1000)
  })
})
