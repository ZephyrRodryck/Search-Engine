import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { VideoCard } from '@/components/results/VideoCard'
import type { SearchResult } from '@/types/api'

function makeResult(overrides: Partial<SearchResult> = {}): SearchResult {
  return {
    title: 'How to use TypeScript',
    url: 'https://youtube.com/watch?v=abc',
    content: 'An introduction to TypeScript.',
    engine: 'youtube',
    score: null,
    category: 'videos',
    published_date: '2024-01-15T00:00:00Z',
    img_src: null,
    thumbnail_src: null,
    thumbnail: 'https://i.ytimg.com/vi/abc/mqdefault.jpg',
    duration: '10:32',
    ...overrides,
  }
}

describe('VideoCard', () => {
  it('renders title as a link', () => {
    render(<VideoCard result={makeResult()} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', 'https://youtube.com/watch?v=abc')
  })

  it('renders duration when available', () => {
    render(<VideoCard result={makeResult()} />)
    expect(screen.getByText('10:32')).toBeInTheDocument()
  })

  it('renders thumbnail image when available', () => {
    const { container } = render(<VideoCard result={makeResult()} />)
    const img = container.querySelector('img')
    expect(img).toHaveAttribute('src', 'https://i.ytimg.com/vi/abc/mqdefault.jpg')
  })

  it('shows fallback icon when no thumbnail', () => {
    const { container } = render(<VideoCard result={makeResult({ thumbnail: null })} />)
    expect(container.querySelector('img')).toBeNull()
  })

  it('handles thumbnail load error by showing fallback', () => {
    const { container } = render(<VideoCard result={makeResult()} />)
    const img = container.querySelector('img')!
    fireEvent.error(img)
    expect(container.querySelector('img')).toBeNull()
  })

  it('renders description when available', () => {
    render(<VideoCard result={makeResult()} />)
    expect(screen.getByText('An introduction to TypeScript.')).toBeInTheDocument()
  })

  it('renders domain attribution', () => {
    render(<VideoCard result={makeResult()} />)
    expect(screen.getByText('youtube.com')).toBeInTheDocument()
  })

  it('renders published date', () => {
    render(<VideoCard result={makeResult()} />)
    expect(screen.getByText(/jan/i)).toBeInTheDocument()
  })
})
