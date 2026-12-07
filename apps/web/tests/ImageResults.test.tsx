import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ImageResults } from '@/components/results/ImageResults'
import type { SearchResult } from '@/types/api'

function makeResult(overrides: Partial<SearchResult> = {}): SearchResult {
  return {
    title: 'Test Image',
    url: 'https://example.com/photo',
    content: '',
    engine: 'google images',
    score: null,
    category: 'images',
    published_date: null,
    img_src: 'https://example.com/photo.jpg',
    thumbnail_src: 'https://example.com/thumb.jpg',
    thumbnail: null,
    duration: null,
    ...overrides,
  }
}

describe('ImageResults', () => {
  it('renders nothing when results are empty', () => {
    const { container } = render(<ImageResults results={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders an image for each result with a thumbnail', () => {
    const results = [makeResult(), makeResult({ title: 'Second', url: 'https://b.com' })]
    render(<ImageResults results={results} />)
    const imgs = screen.getAllByRole('img')
    expect(imgs.length).toBeGreaterThanOrEqual(2)
  })

  it('links each result to its source URL', () => {
    render(<ImageResults results={[makeResult()]} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', 'https://example.com/photo')
  })

  it('shows domain attribution', () => {
    render(<ImageResults results={[makeResult()]} />)
    expect(screen.getByText('example.com')).toBeInTheDocument()
  })

  it('shows fallback placeholder when no thumbnail is available', () => {
    const result = makeResult({ img_src: null, thumbnail_src: null })
    const { container } = render(<ImageResults results={[result]} />)
    // No img element should render (fallback SVG div shown instead)
    const imgs = container.querySelectorAll('img')
    expect(imgs.length).toBe(0)
  })

  it('shows unavailability notice when no results have thumbnails', () => {
    const result = makeResult({ img_src: null, thumbnail_src: null })
    render(<ImageResults results={[result]} />)
    expect(screen.getByText(/thumbnails are not available/i)).toBeInTheDocument()
  })

  it('does not show notice when at least one result has a thumbnail', () => {
    render(<ImageResults results={[makeResult()]} />)
    expect(screen.queryByText(/thumbnails are not available/i)).toBeNull()
  })

  it('handles image load error by hiding the broken image', () => {
    render(<ImageResults results={[makeResult()]} />)
    const img = screen.getByRole('img')
    fireEvent.error(img)
    // After error, img should be replaced by fallback (no img element)
    expect(screen.queryByRole('img')).toBeNull()
  })
})
