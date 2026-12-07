import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchBar } from '@/components/search/SearchBar'

const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
}))

// Mock suggestions so the hook's fetch never fires for real
vi.mock('@/lib/api', () => ({
  suggestions: vi.fn().mockResolvedValue({ query: '', suggestions: [] }),
}))

beforeEach(() => {
  mockPush.mockClear()
})

describe('SearchBar', () => {
  it('renders search input', () => {
    render(<SearchBar />)
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
  })

  it('renders search button', () => {
    render(<SearchBar />)
    expect(screen.getByRole('button', { name: /submit search/i })).toBeInTheDocument()
  })

  it('populates with initialQuery', () => {
    render(<SearchBar initialQuery="hello" />)
    expect(screen.getByRole('searchbox')).toHaveValue('hello')
  })

  it('navigates on Enter', async () => {
    render(<SearchBar />)
    const input = screen.getByRole('searchbox')
    await userEvent.type(input, 'test query')
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining('q=test'))
  })

  it('navigates on button click', async () => {
    render(<SearchBar initialQuery="test" />)
    const btn = screen.getByRole('button', { name: /submit search/i })
    await userEvent.click(btn)
    expect(mockPush).toHaveBeenCalled()
  })

  it('does not navigate for empty query', async () => {
    render(<SearchBar />)
    const btn = screen.getByRole('button', { name: /submit search/i })
    await userEvent.click(btn)
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('closes suggestions list on Escape', () => {
    render(<SearchBar />)
    const input = screen.getByRole('searchbox')
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
