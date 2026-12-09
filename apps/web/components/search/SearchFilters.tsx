'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import type { TimeRange } from '@/types/api'

const TIME_OPTIONS: { label: string; value: TimeRange }[] = [
  { label: 'Any time', value: '' },
  { label: 'Past day', value: 'day' },
  { label: 'Past week', value: 'week' },
  { label: 'Past month', value: 'month' },
  { label: 'Past year', value: 'year' },
]

interface Props {
  query: string
}

export function SearchFilters({ query }: Props) {
  const router = useRouter()
  const sp = useSearchParams()
  const category = sp.get('category') ?? 'general'
  const safe = sp.get('safe') ?? '1'
  const timeRange = (sp.get('time_range') ?? '') as TimeRange
  const page = '1'

  function buildHref(overrides: Record<string, string>) {
    const params = new URLSearchParams({
      q: query,
      category,
      safe,
      page,
      ...(timeRange && { time_range: timeRange }),
      ...overrides,
    })
    // Drop empty time_range from URL
    if (!params.get('time_range')) params.delete('time_range')
    return `/search?${params}`
  }

  function onTimeChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const href = buildHref({ time_range: e.target.value, page: '1' })
    router.push(href)
  }

  function toggleSafe() {
    const next = safe === '0' ? '1' : '0'
    router.push(buildHref({ safe: next, page: '1' }))
  }

  return (
    <div className="flex flex-wrap items-center gap-3 py-2">
      {/* Time range */}
      <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
        <span className="sr-only">Time range</span>
        <select
          value={timeRange}
          onChange={onTimeChange}
          aria-label="Filter by time range"
          className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs text-[var(--fg)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] cursor-pointer"
        >
          {TIME_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </label>

      {/* Safe search toggle */}
      <button
        type="button"
        onClick={toggleSafe}
        aria-pressed={safe === '1'}
        title={safe === '1' ? 'Safe search on — click to turn off' : 'Safe search off — click to turn on'}
        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
          safe === '1'
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
            : 'border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
        }`}
      >
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
        Safe
      </button>
    </div>
  )
}
