/**
 * Document Test Fixtures
 * 
 * Seeded test data for pages, downloads, publications, activities, partners
 */

import type {
  Download,
  Publication,
  ProjectActivity,
  Partner,
  ContactMessage,
  ContentBlock,
} from '@/lib/types'

// ============================================
// Content Blocks
// ============================================
export const testBlocks: ContentBlock[] = [
  {
    id: 'block-hero-001',
    type: 'hero',
    order: 0,
    data: {
      title: 'Welcome to the Project',
      subtitle: 'Project tagline goes here',
      backgroundImage: '/images/hero-bg.jpg',
    },
  },
  {
    id: 'block-richtext-001',
    type: 'richText',
    order: 1,
    data: {
      content: '<p>This is the introduction paragraph.</p><p>Second paragraph here.</p>',
    },
  },
  {
    id: 'block-stats-001',
    type: 'stats',
    order: 2,
    data: {
      items: [
        { label: 'Partners', value: '12' },
        { label: 'Countries', value: '5' },
        { label: 'Publications', value: '25' },
      ],
    },
  },
]



// ============================================
// Downloads
// ============================================
export const testDownloads: Download[] = [
  {
    id: 'download-newsletter-en-001',
    title: 'Newsletter Issue 1',
    description: 'First quarterly newsletter',
    category: 'newsletter',
    language: 'en',
    fileType: 'pdf',
    fileSize: 2048000,
    storagePath: 'downloads/newsletter-issue-1-en.pdf',
    downloadCount: 150,
    assetFamily: 'newsletter-issue-1',
    status: 'published',
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-05'),
  },
  {
    id: 'download-newsletter-de-001',
    title: 'Newsletter Ausgabe 1',
    description: 'Erstes vierteljährliches Newsletter',
    category: 'newsletter',
    language: 'de',
    fileType: 'pdf',
    fileSize: 2100000,
    storagePath: 'downloads/newsletter-issue-1-de.pdf',
    downloadCount: 45,
    assetFamily: 'newsletter-issue-1',
    status: 'published',
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-05'),
  },
  {
    id: 'download-flyer-001',
    title: 'Project Flyer 2024',
    description: 'Overview of the project',
    category: 'flyer',
    language: 'en',
    fileType: 'pdf',
    fileSize: 512000,
    storagePath: 'downloads/project-flyer-2024.pdf',
    downloadCount: 320,
    status: 'published',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-20'),
  },
  {
    id: 'download-draft-001',
    title: 'Draft Download',
    description: 'Unpublished download',
    category: 'book',
    language: 'en',
    fileType: 'pdf',
    fileSize: 1000000,
    storagePath: 'downloads/draft-book.pdf',
    downloadCount: 0,
    status: 'draft',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  },
]

// ============================================
// Publications
// ============================================
export const testPublications: Publication[] = [
  {
    id: 'pub-journal-001',
    slug: 'sustainable-farming-practices',
    title: 'Sustainable Farming Practices in the Digital Age',
    abstract: 'This paper explores the integration of AI technologies in sustainable farming.',
    authors: ['Dr. Jane Smith', 'Prof. John Doe'],
    keywords: ['AI', 'agriculture', 'sustainability'],
    tags: ['research', 'peer-reviewed'],
    type: 'Journal Article',
    year: 2024,
    pdfPath: 'publications/sustainable-farming-practices.pdf',
    doi: '10.1234/example.2024.001',
    status: 'published',
    createdAt: new Date('2024-02-01'),
    updatedAt: new Date('2024-02-15'),
  },
  {
    id: 'pub-conference-001',
    slug: 'ml-crop-prediction',
    title: 'Machine Learning for Crop Yield Prediction',
    abstract: 'A novel approach using ML for accurate crop predictions.',
    authors: ['Dr. Alice Johnson'],
    keywords: ['machine learning', 'crop yield', 'prediction'],
    tags: ['conference', 'methodology'],
    type: 'Conference Paper',
    year: 2024,
    externalUrl: 'https://example.com/conference/paper-001',
    status: 'published',
    createdAt: new Date('2024-03-01'),
    updatedAt: new Date('2024-03-01'),
  },
]

// ============================================
// Project Activities
// ============================================
export const testActivities: ProjectActivity[] = [
  {
    id: 'activity-tpm-001',
    slug: 'tpm-meeting-athens-2024',
    title: 'TPM Meeting in Athens',
    description: 'First transnational project meeting held in Athens.',
    content: [testBlocks[1]],
    category: 'tpm',
    date: new Date('2024-01-15'),
    endDate: new Date('2024-01-17'),
    location: 'Athens, Greece',
    coverImage: '/images/tpm-athens.jpg',
    participants: 25,
    gallery: ['/images/tpm-1.jpg', '/images/tpm-2.jpg'],
    attachments: [],
    status: 'published',
    underDevelopment: false,
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-20'),
  },
  {
    id: 'activity-seminar-001',
    slug: 'webinar-precision-agriculture',
    title: 'Webinar: Precision Agriculture Fundamentals',
    description: 'Online seminar covering precision agriculture basics.',
    content: [],
    category: 'seminar',
    date: new Date('2024-02-20'),
    location: 'Online',
    participants: 120,
    gallery: [],
    attachments: [],
    status: 'published',
    underDevelopment: false,
    createdAt: new Date('2024-02-15'),
    updatedAt: new Date('2024-02-21'),
  },
]

// ============================================
// Partners
// ============================================
export const testPartners: Partner[] = [
  {
    id: 'partner-coordinator-001',
    name: 'Coordinator Organization',
    description: 'Project coordinator — replace with your lead partner.',
    website: 'https://example.com',
    country: 'Germany',
    logoPath: '/branding/partner-placeholder.svg',
    tags: ['coordinator'],
    order: 1,
    status: 'published',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  {
    id: 'partner-ngo-001',
    name: 'Partner Organization',
    description: 'Project partner — replace with a real partner.',
    website: 'https://example.org',
    country: 'Italy',
    logoPath: '/branding/partner-placeholder.svg',
    tags: ['partner'],
    order: 2,
    status: 'published',
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
  },
]

// ============================================
// Contact Messages
// ============================================
export const testMessages: ContactMessage[] = [
  {
    id: 'msg-001',
    name: 'John Researcher',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    phone: '+1234567890',
    message: 'I would like to learn more about collaboration opportunities.',
    read: false,
    createdAt: new Date('2024-01-20'),
  },
  {
    id: 'msg-002',
    name: 'Maria',
    email: 'maria@example.com',
    message: 'When will the next newsletter be published?',
    read: true,
    createdAt: new Date('2024-01-18'),
  },
]

// ============================================
// Helper: Seed All Documents
// ============================================
export function getAllTestDocuments() {
  return {
    downloads: testDownloads,
    publications: testPublications,
    projectActivities: testActivities,
    partners: testPartners,
    contactMessages: testMessages,
  }
}
