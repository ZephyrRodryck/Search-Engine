import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Pagination } from '@/components/results/Pagination'

vi.mock('next/link', () => ({
  default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}))

const defaults = { query: 'test', category: 'general' as const, safe: 1, hasMore: true }

describe('Pagination', () => {
  it('shows disabled Prev on page 1', () => {
    render(<Pagination {...defaults} page={1} />)
    expect(screen.getByText(/previous/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /previous/i })).not.toBeInTheDocument()
  })

  it('shows Previous link on page 2', () => {
    render(<Pagination {...defaults} page={2} />)
    const link = screen.getByRole('link', { name: /previous/i })
    expect(link).toHaveAttribute('href', expect.stringContaining('page=1'))
  })

  it('shows Next link when hasMore is true', () => {
    render(<Pagination {...defaults} page={1} />)
    const link = screen.getByRole('link', { name: /next/i })
    expect(link).toHaveAttribute('href', expect.stringContaining('page=2'))
  })

  it('shows disabled Next when hasMore is false', () => {
    render(<Pagination {...defaults} page={1} hasMore={false} />)
    expect(screen.queryByRole('link', { name: /next/i })).not.toBeInTheDocument()
  })

  it('displays current page number', () => {
    render(<Pagination {...defaults} page={3} />)
    expect(screen.getByText('Page 3')).toBeInTheDocument()
  })

  it('renders nothing when page 1 and no more results', () => {
    const { container } = render(<Pagination {...defaults} page={1} hasMore={false} />)
    expect(container.firstChild).toBeNull()
  })

  it('preserves category in href', () => {
    render(<Pagination {...defaults} page={1} category="news" />)
    const link = screen.getByRole('link', { name: /next/i })
    expect(link.getAttribute('href')).toContain('category=news')
  })

  it('preserves time_range in href when provided', () => {
    render(<Pagination {...defaults} page={1} time_range="week" />)
    const link = screen.getByRole('link', { name: /next/i })
    expect(link.getAttribute('href')).toContain('time_range=week')
  })
})
