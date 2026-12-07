import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useSearchHistory } from '@/hooks/useSearchHistory'

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value },
    removeItem: (key: string) => { delete store[key] },
    clear: () => { store = {} },
  }
})()

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true })
  localStorageMock.clear()
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('useSearchHistory', () => {
  it('starts with empty history', () => {
    const { result } = renderHook(() => useSearchHistory())
    expect(result.current.history).toEqual([])
  })

  it('adds a search entry', () => {
    const { result } = renderHook(() => useSearchHistory())
    act(() => { result.current.add('typescript') })
    expect(result.current.history).toContain('typescript')
  })

  it('deduplicates: same query moved to front', () => {
    const { result } = renderHook(() => useSearchHistory())
    act(() => { result.current.add('react') })
    act(() => { result.current.add('typescript') })
    act(() => { result.current.add('react') })
    expect(result.current.history[0]).toBe('react')
    expect(result.current.history.filter((h) => h === 'react')).toHaveLength(1)
  })

  it('removes a specific entry', () => {
    const { result } = renderHook(() => useSearchHistory())
    act(() => { result.current.add('react') })
    act(() => { result.current.add('typescript') })
    act(() => { result.current.remove('react') })
    expect(result.current.history).not.toContain('react')
    expect(result.current.history).toContain('typescript')
  })

  it('clears all history', () => {
    const { result } = renderHook(() => useSearchHistory())
    act(() => { result.current.add('react') })
    act(() => { result.current.add('typescript') })
    act(() => { result.current.clear() })
    expect(result.current.history).toEqual([])
  })

  it('limits entries to 20', () => {
    const { result } = renderHook(() => useSearchHistory())
    act(() => {
      for (let i = 0; i < 25; i++) result.current.add(`query ${i}`)
    })
    expect(result.current.history.length).toBeLessThanOrEqual(20)
  })

  it('ignores empty or whitespace-only queries', () => {
    const { result } = renderHook(() => useSearchHistory())
    act(() => { result.current.add('   ') })
    act(() => { result.current.add('') })
    expect(result.current.history).toEqual([])
  })

  it('persists to localStorage', () => {
    const { result } = renderHook(() => useSearchHistory())
    act(() => { result.current.add('vue') })
    const stored = JSON.parse(localStorageMock.getItem('search_history') ?? '[]')
    expect(stored).toContain('vue')
  })
})
