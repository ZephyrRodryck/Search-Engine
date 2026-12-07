import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ResultCard } from '@/components/results/ResultCard'
import type { SearchResult } from '@/types/api'

const base: SearchResult = {
  title: 'TypeScript',
  url: 'https://www.typescriptlang.org/',
  content: 'TypeScript is JavaScript with syntax for types.',
  engine: 'duckduckgo',
  score: 0.95,
  category: 'general',
  published_date: null,
  img_src: null,
  thumbnail_src: null,
  thumbnail: null,
  duration: null,
}

describe('ResultCard', () => {
  it('renders title as a link', () => {
    render(<ResultCard result={base} />)
    const link = screen.getByRole('link', { name: /typescript/i })
    expect(link).toHaveAttribute('href', base.url)
  })

  it('renders content', () => {
    render(<ResultCard result={base} />)
    expect(screen.getByText(/javascript with syntax/i)).toBeInTheDocument()
  })

  it('renders domain', () => {
    render(<ResultCard result={base} />)
    expect(screen.getByText('typescriptlang.org')).toBeInTheDocument()
  })

  it('hides content when empty string', () => {
    render(<ResultCard result={{ ...base, content: '' }} />)
    expect(screen.queryByText(/javascript/i)).not.toBeInTheDocument()
  })

  it('renders published_date when present', () => {
    render(<ResultCard result={{ ...base, published_date: '2024-06-01T00:00:00Z' }} />)
    expect(screen.getByText(/jun/i)).toBeInTheDocument()
  })

  it('hides score and date when both null', () => {
    const { container } = render(<ResultCard result={{ ...base, score: null, published_date: null }} />)
    expect(container.querySelector('[class*="mt-1.5"]')?.textContent).toBe('')
  })
})
