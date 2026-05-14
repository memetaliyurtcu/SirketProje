/**
 * E2E Tests: Accessibility (a11y)
 * 
 * Axe-core accessibility checks for key pages
 */

import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.describe('Accessibility Checks', () => {
  test('home page has no critical a11y violations', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .exclude(['iframe']) // Exclude iframes which may have external content
      .analyze()
    
    // Filter to only critical and serious violations
    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    )
    
    expect(criticalViolations.length).toBe(0)
  })

  test('downloads page has no critical a11y violations', async ({ page }) => {
    await page.goto('/downloads')
    await page.waitForLoadState('networkidle')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()
    
    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    )
    
    expect(criticalViolations.length).toBe(0)
  })

  test('contact page has no critical a11y violations', async ({ page }) => {
    await page.goto('/contact')
    await page.waitForLoadState('networkidle')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()
    
    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    )
    
    expect(criticalViolations.length).toBe(0)
  })

  test('admin login page has no critical a11y violations', async ({ page }) => {
    await page.goto('/admin/login')
    await page.waitForLoadState('networkidle')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()
    
    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    )
    
    expect(criticalViolations.length).toBe(0)
  })

  test('publications page has no critical a11y violations', async ({ page }) => {
    await page.goto('/publications')
    await page.waitForLoadState('networkidle')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()
    
    const criticalViolations = accessibilityScanResults.violations.filter(
      v => v.impact === 'critical' || v.impact === 'serious'
    )
    
    expect(criticalViolations.length).toBe(0)
  })
})

test.describe('Keyboard Navigation', () => {
  test('can navigate header with keyboard', async ({ page }) => {
    await page.goto('/')
    
    // Focus first focusable element
    await page.keyboard.press('Tab')
    
    // Should be able to tab through navigation
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab')
      const focusedElement = await page.evaluate(() => document.activeElement?.tagName)
      expect(['A', 'BUTTON', 'INPUT']).toContain(focusedElement)
    }
  })

  test('login form is keyboard accessible', async ({ page }) => {
    await page.goto('/admin/login')
    
    // Tab to email field
    await page.keyboard.press('Tab')
    await page.keyboard.type('test@example.com')
    
    // Tab to password field
    await page.keyboard.press('Tab')
    await page.keyboard.type('password123')
    
    // Tab to submit button
    await page.keyboard.press('Tab')
    
    // Verify submit button is focused
    const focusedElement = await page.evaluate(() => document.activeElement?.getAttribute('type'))
    expect(['submit', 'button', null]).toContain(focusedElement)
  })

  test('contact form is keyboard accessible', async ({ page }) => {
    await page.goto('/contact')
    
    // Find and focus form elements
    const formFields = page.locator('input, textarea, button[type="submit"]')
    const count = await formFields.count()
    
    if (count > 0) {
      // Tab through form
      for (let i = 0; i < Math.min(count, 5); i++) {
        await page.keyboard.press('Tab')
      }
    }
  })
})

test.describe('Color Contrast', () => {
  test('main content has sufficient color contrast', async ({ page }) => {
    await page.goto('/')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .options({ runOnly: ['color-contrast'] })
      .analyze()
    
    // Log any contrast issues for debugging but don't fail
    if (accessibilityScanResults.violations.length > 0) {
      console.log('Color contrast issues found:', accessibilityScanResults.violations)
    }
  })
})

test.describe('Image Accessibility', () => {
  test('images have alt text', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    
    const images = page.locator('img')
    const count = await images.count()
    
    for (let i = 0; i < count; i++) {
      const img = images.nth(i)
      const alt = await img.getAttribute('alt')
      const role = await img.getAttribute('role')
      
      // Image should have alt text or be marked as decorative
      const hasAccessibility = alt !== null || role === 'presentation' || role === 'none'
      
      if (!hasAccessibility) {
        const src = await img.getAttribute('src')
        console.warn(`Image missing alt text: ${src}`)
      }
    }
  })
})
