import Link from 'next/link'
import type { SearchCategory, TimeRange } from '@/types/api'

interface Props {
  query: string
  page: number
  category: SearchCategory
  safe: number
  time_range?: TimeRange
  hasMore: boolean
}

function pageHref(query: string, page: number, category: SearchCategory, safe: number, time_range?: TimeRange) {
  const params = new URLSearchParams({
    q: query,
    page: String(page),
    category,
    safe: String(safe),
  })
  if (time_range) params.set('time_range', time_range)
  return `/search?${params}`
}

export function Pagination({ query, page, category, safe, time_range, hasMore }: Props) {
  const prevPage = page - 1
  const nextPage = page + 1
  const maxPage = 50

  if (page === 1 && !hasMore) return null

  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center gap-3">
      {page > 1 ? (
        <Link
          href={pageHref(query, prevPage, category, safe, time_range)}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm text-[var(--fg)] hover:bg-[var(--surface)] transition-colors"
        >
          ← Previous
        </Link>
      ) : (
        <span className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm text-[var(--muted)] opacity-40 cursor-not-allowed">
          ← Previous
        </span>
      )}

      <span className="text-sm text-[var(--muted)]">Page {page}</span>

      {hasMore && page < maxPage ? (
        <Link
          href={pageHref(query, nextPage, category, safe, time_range)}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm text-[var(--fg)] hover:bg-[var(--surface)] transition-colors"
        >
          Next →
        </Link>
      ) : (
        <span className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm text-[var(--muted)] opacity-40 cursor-not-allowed">
          Next →
        </span>
      )}
    </nav>
  )
}
