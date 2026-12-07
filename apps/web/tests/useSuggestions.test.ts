import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useSuggestions } from '@/hooks/useSuggestions'

vi.mock('@/lib/api', () => ({
  suggestions: vi.fn().mockResolvedValue({ query: 'ts', suggestions: ['typescript', 'typedoc'] }),
}))

import { suggestions as mockSuggestions } from '@/lib/api'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('useSuggestions', () => {
  it('returns empty for short query', () => {
    const { result } = renderHook(() => useSuggestions('t'))
    expect(result.current.items).toEqual([])
  })

  it('fetches after debounce delay', async () => {
    const { result } = renderHook(() => useSuggestions('ts'))
    expect(result.current.items).toEqual([])
    // advance past 250ms debounce, then flush microtasks for the resolved promise
    await act(async () => {
      vi.advanceTimersByTime(300)
      await Promise.resolve()
    })
    expect(result.current.items).toContain('typescript')
  })

  it('does not fetch before debounce delay', () => {
    renderHook(() => useSuggestions('ts'))
    act(() => { vi.advanceTimersByTime(100) })
    expect(mockSuggestions).not.toHaveBeenCalled()
  })

  it('clears results when query drops below minLength', async () => {
    const { result, rerender } = renderHook(({ q }) => useSuggestions(q), { initialProps: { q: 'ts' } })
    await act(async () => {
      vi.advanceTimersByTime(300)
      await Promise.resolve()
    })
    expect(result.current.items.length).toBeGreaterThan(0)
    rerender({ q: 't' })
    expect(result.current.items).toEqual([])
  })

  it('clears via clear()', async () => {
    const { result } = renderHook(() => useSuggestions('ts'))
    await act(async () => {
      vi.advanceTimersByTime(300)
      await Promise.resolve()
    })
    expect(result.current.items.length).toBeGreaterThan(0)
    act(() => result.current.clear())
    expect(result.current.items).toEqual([])
  })

  it('handles API error gracefully', async () => {
    vi.mocked(mockSuggestions).mockRejectedValueOnce(new Error('network'))
    const { result } = renderHook(() => useSuggestions('ts'))
    await act(async () => {
      vi.advanceTimersByTime(300)
      await Promise.resolve()
    })
    expect(result.current.items).toEqual([])
  })
})
