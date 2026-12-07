'use client'

import { useState, useCallback, useEffect } from 'react'

const STORAGE_KEY = 'search_history'
const MAX_ENTRIES = 20

function readHistory(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x): x is string => typeof x === 'string')
  } catch {
    return []
  }
}

function writeHistory(entries: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // localStorage unavailable (private mode, quota exceeded) — silently ignore
  }
}

export function useSearchHistory() {
  const [history, setHistory] = useState<string[]>([])

  // Hydrate from localStorage after mount (avoids SSR mismatch)
  useEffect(() => {
    setHistory(readHistory())
  }, [])

  const add = useCallback((query: string) => {
    const q = query.trim()
    if (!q) return
    setHistory((prev) => {
      const deduped = [q, ...prev.filter((h) => h !== q)].slice(0, MAX_ENTRIES)
      writeHistory(deduped)
      return deduped
    })
  }, [])

  const remove = useCallback((query: string) => {
    setHistory((prev) => {
      const updated = prev.filter((h) => h !== query)
      writeHistory(updated)
      return updated
    })
  }, [])

  const clear = useCallback(() => {
    setHistory([])
    writeHistory([])
  }, [])

  return { history, add, remove, clear }
}
