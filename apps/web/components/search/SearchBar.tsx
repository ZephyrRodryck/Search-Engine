'use client'

import { useState, useRef, useId, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useSuggestions } from '@/hooks/useSuggestions'
import { useSearchHistory } from '@/hooks/useSearchHistory'
import type { SearchCategory } from '@/types/api'

interface Props {
  initialQuery?: string
  initialCategory?: SearchCategory
  autoFocus?: boolean
}

/** Wrap the matched part of a suggestion in a <mark> for screen readers + visual highlight. */
function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-transparent font-semibold text-[var(--fg)]">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  )
}

export function SearchBar({ initialQuery = '', initialCategory = 'general', autoFocus = false }: Props) {
  const [query, setQuery] = useState(initialQuery)
  const [activeIdx, setActiveIdx] = useState(-1)
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const { items: suggestions, clear: clearSuggestions } = useSuggestions(open ? query : '')
  const { history, add: addHistory, remove: removeHistory, clear: clearHistory } = useSearchHistory()

  // Show history items when input is focused and query is empty; show suggestions otherwise
  const showHistory = open && query.trim() === '' && history.length > 0
  const showSuggestions = open && query.trim() !== '' && suggestions.length > 0
  const showList = showHistory || showSuggestions
  const listItems = showHistory ? history : suggestions

  // Global keyboard shortcut: / and Ctrl+K to focus the search input
  const focusInput = useCallback(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // Skip if user is already in an input/textarea/select
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === '/' || (e.ctrlKey && e.key === 'k')) {
        e.preventDefault()
        focusInput()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [focusInput])

  function submit(q: string) {
    const trimmed = q.trim()
    if (!trimmed) return
    addHistory(trimmed)
    clearSuggestions()
    setOpen(false)
    setActiveIdx(-1)
    router.push(`/search?q=${encodeURIComponent(trimmed)}&category=${initialCategory}`)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || listItems.length === 0) {
      if (e.key === 'Enter') submit(query)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => Math.min(i + 1, listItems.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => Math.max(i - 1, -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (activeIdx >= 0 && listItems[activeIdx]) {
        setQuery(listItems[activeIdx])
        submit(listItems[activeIdx])
      } else {
        submit(query)
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
      setActiveIdx(-1)
    }
  }

  return (
    <div className="relative w-full" role="combobox" aria-expanded={showList} aria-haspopup="listbox">
      <div className="flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.35)] focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent)]/25 transition-colors">
        <svg
          className="ml-4 h-5 w-5 shrink-0 text-[var(--muted)]"
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          role="searchbox"
          aria-label="Search"
          aria-autocomplete="list"
          aria-controls={showList ? listId : undefined}
          aria-activedescendant={activeIdx >= 0 ? `${listId}-${activeIdx}` : undefined}
          value={query}
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
          placeholder="Search…"
          className="min-w-0 flex-1 bg-transparent py-3.5 pl-3 pr-2 text-base text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none"
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActiveIdx(-1) }}
          onKeyDown={onKeyDown}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onFocus={() => setOpen(true)}
        />
        <button
          type="button"
          aria-label="Submit search"
          onClick={() => submit(query)}
          className="mr-1.5 rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
        >
          Search
        </button>
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={showHistory ? 'Recent searches' : 'Search suggestions'}
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_16px_40px_-16px_rgba(0,0,0,0.45)]"
        >
          {showHistory && (
            <li className="flex items-center justify-between px-4 py-1.5 text-xs text-[var(--muted)]" role="presentation">
              <span>Recent searches</span>
              <button
                type="button"
                onClick={clearHistory}
                aria-label="Clear all history"
                className="hover:text-[var(--fg)] transition-colors"
              >
                Clear
              </button>
            </li>
          )}
          {listItems.map((s, i) => (
            <li
              key={s}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === activeIdx}
              onMouseDown={() => { setQuery(s); submit(s) }}
              onMouseEnter={() => setActiveIdx(i)}
              className={`flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm ${i === activeIdx ? 'bg-[var(--surface-2)]' : 'hover:bg-[var(--surface-2)]'}`}
            >
              <svg className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                {showHistory
                  ? <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
                  : <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 19A8 8 0 1 0 11 3a8 8 0 0 0 0 16z" />
                }
              </svg>
              <span className="flex-1 truncate text-[var(--fg)]">
                <HighlightMatch text={s} query={showSuggestions ? query : ''} />
              </span>
              {showHistory && (
                <button
                  type="button"
                  aria-label={`Remove "${s}" from history`}
                  onMouseDown={(e) => { e.stopPropagation(); removeHistory(s) }}
                  className="ml-1 shrink-0 rounded p-0.5 text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
