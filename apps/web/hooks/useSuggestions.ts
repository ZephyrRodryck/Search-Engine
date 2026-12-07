'use client'

import { useState, useEffect, useRef } from 'react'
import { suggestions as fetchSuggestions } from '@/lib/api'

export function useSuggestions(query: string, minLength = 2) {
  const [items, setItems] = useState<string[]>([])
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    if (query.length < minLength) {
      setItems([])
      return
    }

    const timer = setTimeout(() => {
      abortRef.current?.abort()
      const ctrl = new AbortController()
      abortRef.current = ctrl

      fetchSuggestions(query, ctrl.signal)
        .then((res) => setItems(res.suggestions))
        .catch(() => setItems([]))
    }, 250)

    return () => {
      clearTimeout(timer)
      abortRef.current?.abort()
    }
  }, [query, minLength])

  function clear() {
    setItems([])
  }

  return { items, clear }
}
