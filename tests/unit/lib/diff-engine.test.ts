/**
 * Unit Tests for Diff Engine
 * 
 * Tests the git-like diff computation for document changes
 */

import { describe, it, expect } from 'vitest'
import {
  computeDiff,
  computeFieldDiffs,
  computeArrayDiff,
  computeBlockDiffs,
  generateChangeSummary,
} from '@/lib/revision/diff-engine'
import type { ContentBlock, StructuredDiff } from '@/lib/types'

// ============================================
// computeDiff - Main Entry Point
// ============================================
describe('computeDiff', () => {
  describe('create/delete cases', () => {
    it('should detect all fields as added when before is null', () => {
      const after = { title: 'New Page', slug: 'new-page', status: 'draft' }
      const diff = computeDiff(null, after)

      expect(diff.fieldDiffs).toHaveLength(3)
      expect(diff.fieldDiffs.every(d => d.type === 'added')).toBe(true)
      expect(diff.fieldDiffs.find(d => d.path === 'title')?.to).toBe('New Page')
    })

    it('should detect all fields as removed when after is null', () => {
      const before = { title: 'Old Page', slug: 'old-page', status: 'published' }
      const diff = computeDiff(before, null)

      expect(diff.fieldDiffs).toHaveLength(3)
      expect(diff.fieldDiffs.every(d => d.type === 'removed')).toBe(true)
      expect(diff.fieldDiffs.find(d => d.path === 'title')?.from).toBe('Old Page')
    })

    it('should return empty diff when both are null', () => {
      const diff = computeDiff(null, null)
      expect(diff.fieldDiffs).toHaveLength(0)
      expect(diff.arrayDiffs).toHaveLength(0)
      expect(diff.blockDiffs).toHaveLength(0)
    })
  })

  describe('primitive field changes', () => {
    it('should detect changed string field', () => {
      const before = { title: 'Old Title', status: 'draft' }
      const after = { title: 'New Title', status: 'draft' }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(1)
      expect(diff.fieldDiffs[0]).toEqual({
        path: 'title',
        type: 'changed',
        from: 'Old Title',
        to: 'New Title',
      })
    })

    it('should detect changed number field', () => {
      const before = { downloadCount: 10 }
      const after = { downloadCount: 25 }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(1)
      expect(diff.fieldDiffs[0].path).toBe('downloadCount')
      expect(diff.fieldDiffs[0].from).toBe(10)
      expect(diff.fieldDiffs[0].to).toBe(25)
    })

    it('should detect changed boolean field', () => {
      const before = { underDevelopment: false }
      const after = { underDevelopment: true }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(1)
      expect(diff.fieldDiffs[0].type).toBe('changed')
    })

    it('should detect added field', () => {
      const before = { title: 'Page' }
      const after = { title: 'Page', description: 'New description' }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(1)
      expect(diff.fieldDiffs[0]).toMatchObject({
        path: 'description',
        type: 'added',
        to: 'New description',
      })
    })

    it('should detect removed field', () => {
      const before = { title: 'Page', description: 'Old description' }
      const after = { title: 'Page' }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(1)
      expect(diff.fieldDiffs[0]).toMatchObject({
        path: 'description',
        type: 'removed',
        from: 'Old description',
      })
    })

    it('should ignore timestamp fields', () => {
      const before = { title: 'Page', updatedAt: new Date('2024-01-01'), createdAt: new Date('2024-01-01') }
      const after = { title: 'Page', updatedAt: new Date('2024-01-15'), createdAt: new Date('2024-01-01') }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(0)
    })

    it('should ignore id field', () => {
      const before = { id: 'doc-001', title: 'Page' }
      const after = { id: 'doc-001', title: 'Page' }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(0)
    })
  })

  describe('nested object changes', () => {
    it('should detect changes in nested objects', () => {
      const before = { seo: { title: 'Old SEO Title', description: 'Old desc' } }
      const after = { seo: { title: 'New SEO Title', description: 'Old desc' } }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(1)
      expect(diff.fieldDiffs[0].path).toBe('seo.title')
      expect(diff.fieldDiffs[0].from).toBe('Old SEO Title')
      expect(diff.fieldDiffs[0].to).toBe('New SEO Title')
    })

    it('should detect added nested field', () => {
      const before = { seo: { title: 'Title' } }
      const after = { seo: { title: 'Title', ogImage: '/new-image.jpg' } }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(1)
      expect(diff.fieldDiffs[0].path).toBe('seo.ogImage')
      expect(diff.fieldDiffs[0].type).toBe('added')
    })

    it('should detect multiple nested changes', () => {
      const before = { seo: { title: 'Old', description: 'Old desc' } }
      const after = { seo: { title: 'New', description: 'New desc' } }
      const diff = computeDiff(before, after)

      expect(diff.fieldDiffs).toHaveLength(2)
      expect(diff.fieldDiffs.map(d => d.path).sort()).toEqual(['seo.description', 'seo.title'])
    })
  })
})

// ============================================
// computeArrayDiff
// ============================================
describe('computeArrayDiff', () => {
  describe('primitive arrays', () => {
    it('should detect added items in string array', () => {
      const before = ['tag1', 'tag2']
      const after = ['tag1', 'tag2', 'tag3']
      const diff = computeArrayDiff(before, after, 'tags')

      expect(diff.ops).toHaveLength(1)
      expect(diff.ops[0].type).toBe('add')
      expect(diff.ops[0].toValue).toBe('tag3')
    })

    it('should detect removed items in string array', () => {
      const before = ['tag1', 'tag2', 'tag3']
      const after = ['tag1', 'tag3']
      const diff = computeArrayDiff(before, after, 'tags')

      expect(diff.ops).toHaveLength(1)
      expect(diff.ops[0].type).toBe('remove')
      expect(diff.ops[0].fromValue).toBe('tag2')
    })

    it('should handle empty to filled array', () => {
      const before: string[] = []
      const after = ['new-item']
      const diff = computeArrayDiff(before, after, 'items')

      expect(diff.ops).toHaveLength(1)
      expect(diff.ops[0].type).toBe('add')
    })

    it('should handle filled to empty array', () => {
      const before = ['item1', 'item2']
      const after: string[] = []
      const diff = computeArrayDiff(before, after, 'items')

      expect(diff.ops).toHaveLength(2)
      expect(diff.ops.every(o => o.type === 'remove')).toBe(true)
    })
  })

  describe('object arrays with stable keys', () => {
    it('should detect added object by id', () => {
      const before = [{ id: '1', name: 'Item 1' }]
      const after = [{ id: '1', name: 'Item 1' }, { id: '2', name: 'Item 2' }]
      const diff = computeArrayDiff(before, after, 'items')

      const addOps = diff.ops.filter(o => o.type === 'add')
      expect(addOps).toHaveLength(1)
      expect(addOps[0].key).toBe('2')
    })

    it('should detect removed object by id', () => {
      const before = [{ id: '1', name: 'Item 1' }, { id: '2', name: 'Item 2' }]
      const after = [{ id: '1', name: 'Item 1' }]
      const diff = computeArrayDiff(before, after, 'items')

      const removeOps = diff.ops.filter(o => o.type === 'remove')
      expect(removeOps).toHaveLength(1)
      expect(removeOps[0].key).toBe('2')
    })

    it('should detect updated object', () => {
      const before = [{ id: '1', name: 'Old Name' }]
      const after = [{ id: '1', name: 'New Name' }]
      const diff = computeArrayDiff(before, after, 'items')

      const updateOps = diff.ops.filter(o => o.type === 'update')
      expect(updateOps).toHaveLength(1)
      expect(updateOps[0].key).toBe('1')
    })

    it('should detect moved object', () => {
      const before = [{ id: '1', name: 'First' }, { id: '2', name: 'Second' }]
      const after = [{ id: '2', name: 'Second' }, { id: '1', name: 'First' }]
      const diff = computeArrayDiff(before, after, 'items')

      const moveOps = diff.ops.filter(o => o.type === 'move')
      expect(moveOps.length).toBeGreaterThanOrEqual(1)
    })
  })
})

// ============================================
// computeBlockDiffs
// ============================================
describe('computeBlockDiffs', () => {
  const createBlock = (id: string, type: string, data: Record<string, unknown>, order: number): ContentBlock => ({
    id,
    type: type as ContentBlock['type'],
    data,
    order,
  })

  it('should detect added block', () => {
    const before: ContentBlock[] = []
    const after: ContentBlock[] = [createBlock('block-1', 'richText', { content: 'Hello' }, 0)]
    const diffs = computeBlockDiffs(before, after)

    expect(diffs).toHaveLength(1)
    expect(diffs[0].type).toBe('added')
    expect(diffs[0].blockId).toBe('block-1')
    expect(diffs[0].blockType).toBe('richText')
    expect(diffs[0].toIndex).toBe(0)
  })

  it('should detect removed block', () => {
    const before: ContentBlock[] = [createBlock('block-1', 'hero', { title: 'Welcome' }, 0)]
    const after: ContentBlock[] = []
    const diffs = computeBlockDiffs(before, after)

    expect(diffs).toHaveLength(1)
    expect(diffs[0].type).toBe('removed')
    expect(diffs[0].blockId).toBe('block-1')
    expect(diffs[0].fromIndex).toBe(0)
  })

  it('should detect moved block', () => {
    const before: ContentBlock[] = [
      createBlock('block-1', 'hero', {}, 0),
      createBlock('block-2', 'richText', {}, 1),
    ]
    const after: ContentBlock[] = [
      createBlock('block-2', 'richText', {}, 0),
      createBlock('block-1', 'hero', {}, 1),
    ]
    const diffs = computeBlockDiffs(before, after)

    // Both blocks have been reordered, so we should have diffs for both
    // Note: When 'order' field changes, it's detected as 'updated' with fromIndex/toIndex
    expect(diffs.length).toBeGreaterThanOrEqual(1)
    const block1Diff = diffs.find(d => d.blockId === 'block-1')
    expect(block1Diff).toBeDefined()
    expect(block1Diff!.fromIndex).toBe(0)
    expect(block1Diff!.toIndex).toBe(1)
  })

  it('should detect updated block with field changes', () => {
    const before: ContentBlock[] = [
      createBlock('block-1', 'richText', { content: 'Old content' }, 0),
    ]
    const after: ContentBlock[] = [
      createBlock('block-1', 'richText', { content: 'New content' }, 0),
    ]
    const diffs = computeBlockDiffs(before, after)

    expect(diffs).toHaveLength(1)
    expect(diffs[0].type).toBe('updated')
    expect(diffs[0].fieldDiffs).toBeDefined()
    expect(diffs[0].fieldDiffs!.length).toBeGreaterThan(0)
  })

  it('should handle combined move and update', () => {
    const before: ContentBlock[] = [
      createBlock('block-1', 'hero', { title: 'Old' }, 0),
      createBlock('block-2', 'richText', {}, 1),
    ]
    const after: ContentBlock[] = [
      createBlock('block-2', 'richText', {}, 0),
      createBlock('block-1', 'hero', { title: 'New' }, 1),
    ]
    const diffs = computeBlockDiffs(before, after)

    const block1Diff = diffs.find(d => d.blockId === 'block-1')
    expect(block1Diff).toBeDefined()
    expect(block1Diff!.type).toBe('updated') // Updated takes priority when both moved and updated
    expect(block1Diff!.fromIndex).toBe(0)
    expect(block1Diff!.toIndex).toBe(1)
  })
})

// ============================================
// generateChangeSummary
// ============================================
describe('generateChangeSummary', () => {
  it('should summarize create action', () => {
    const diff: StructuredDiff = {
      fieldDiffs: [{ path: 'title', type: 'added', to: 'New Page' }],
      arrayDiffs: [],
      blockDiffs: [],
    }
    const summary = generateChangeSummary(diff, 'sitePage', 'create')

    expect(summary).toContain('Created new page')
  })

  it('should summarize delete action', () => {
    const diff: StructuredDiff = {
      fieldDiffs: [{ path: 'title', type: 'removed', from: 'Old Page' }],
      arrayDiffs: [],
      blockDiffs: [],
    }
    const summary = generateChangeSummary(diff, 'sitePage', 'delete')

    expect(summary).toContain('Deleted page')
  })

  it('should summarize revert action', () => {
    const diff: StructuredDiff = {
      fieldDiffs: [],
      arrayDiffs: [],
      blockDiffs: [],
    }
    const summary = generateChangeSummary(diff, 'download', 'revert')

    expect(summary).toContain('Reverted download to previous version')
  })

  it('should list changed fields', () => {
    const diff: StructuredDiff = {
      fieldDiffs: [
        { path: 'title', type: 'changed', from: 'Old', to: 'New' },
        { path: 'description', type: 'changed', from: 'Old desc', to: 'New desc' },
      ],
      arrayDiffs: [],
      blockDiffs: [],
    }
    const summary = generateChangeSummary(diff, 'sitePage', 'update')

    expect(summary.some(s => s.includes('title') && s.includes('description'))).toBe(true)
  })

  it('should summarize block changes', () => {
    const diff: StructuredDiff = {
      fieldDiffs: [],
      arrayDiffs: [],
      blockDiffs: [
        { blockId: 'b1', type: 'added', blockType: 'richText', toIndex: 0 },
        { blockId: 'b2', type: 'removed', blockType: 'hero', fromIndex: 1 },
      ],
    }
    const summary = generateChangeSummary(diff, 'sitePage', 'update')

    expect(summary.some(s => s.includes('Added 1 block'))).toBe(true)
    expect(summary.some(s => s.includes('Removed 1 block'))).toBe(true)
  })

  it('should return default message when no changes', () => {
    const diff: StructuredDiff = {
      fieldDiffs: [],
      arrayDiffs: [],
      blockDiffs: [],
    }
    const summary = generateChangeSummary(diff, 'sitePage', 'update')

    expect(summary).toContain('No significant changes detected')
  })
})

// ============================================
// computeFieldDiffs (helper)
// ============================================
describe('computeFieldDiffs', () => {
  it('should handle deeply nested objects', () => {
    const before = { level1: { level2: { level3: 'old' } } }
    const after = { level1: { level2: { level3: 'new' } } }
    const diffs = computeFieldDiffs(before, after)

    expect(diffs).toHaveLength(1)
    expect(diffs[0].path).toBe('level1.level2.level3')
  })

  it('should use base path prefix', () => {
    const before = { name: 'old' }
    const after = { name: 'new' }
    const diffs = computeFieldDiffs(before, after, 'data')

    expect(diffs).toHaveLength(1)
    expect(diffs[0].path).toBe('data.name')
  })
})
