import type { Metadata } from 'next'
import { Suspense } from 'react'
import { search as fetchSearch } from '@/lib/api'
import { ApiError } from '@/lib/api'
import { SearchBar } from '@/components/search/SearchBar'
import { CategoryTabs } from '@/components/search/CategoryTabs'
import { SearchFilters } from '@/components/search/SearchFilters'
import { ResultCard } from '@/components/results/ResultCard'
import { NewsCard } from '@/components/results/NewsCard'
import { VideoCard } from '@/components/results/VideoCard'
import { ImageResults } from '@/components/results/ImageResults'
import { AnswerBox } from '@/components/results/AnswerBox'
import { InfoBox } from '@/components/results/InfoBox'
import { Pagination } from '@/components/results/Pagination'
import { ResultsSkeleton } from '@/components/results/ResultsSkeleton'
import { Wordmark } from '@/components/brand/Wordmark'
import type { SearchCategory, TimeRange } from '@/types/api'

// Next.js 15: searchParams is a Promise
interface PageProps {
  searchParams: Promise<{ q?: string; page?: string; category?: string; safe?: string; time_range?: string }>
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const sp = await searchParams
  const q = sp.q?.trim() ?? ''
  return { title: q || 'Search' }
}

const VALID_CATEGORIES = new Set(['general', 'images', 'videos', 'news', 'map', 'science'])
const VALID_TIME_RANGES = new Set(['', 'day', 'week', 'month', 'year'])

function parseParams(sp: { q?: string; page?: string; category?: string; safe?: string; time_range?: string }) {
  const q = sp.q?.trim() ?? ''
  const page = Math.max(1, Math.min(50, parseInt(sp.page ?? '1', 10) || 1))
  const rawCat = sp.category ?? 'general'
  const category: SearchCategory = VALID_CATEGORIES.has(rawCat) ? (rawCat as SearchCategory) : 'general'
  const rawSafe = parseInt(sp.safe ?? '1', 10)
  const safe = (rawSafe === 0 || rawSafe === 1 || rawSafe === 2 ? rawSafe : 1) as 0 | 1 | 2
  const rawTimeRange = sp.time_range ?? ''
  const time_range: TimeRange = VALID_TIME_RANGES.has(rawTimeRange) ? (rawTimeRange as TimeRange) : ''
  return { q, page, category, safe, time_range }
}

async function Results({
  q, page, category, safe, time_range,
}: {
  q: string; page: number; category: SearchCategory; safe: 0 | 1 | 2; time_range: TimeRange
}) {
  if (!q) {
    return (
      <div className="mt-12 text-center text-sm text-[var(--muted)]">
        Enter a query to search.
      </div>
    )
  }

  let data
  try {
    data = await fetchSearch({ q, page, category, safe, time_range: time_range || undefined })
  } catch (err) {
    const isApiErr = err instanceof ApiError
    const code = isApiErr ? err.code : 'UNKNOWN'
    const message = isApiErr ? err.message : 'An unexpected error occurred.'

    return (
      <div role="alert" className="mt-8 max-w-lg rounded-xl border border-red-200 bg-red-50 px-5 py-4 dark:border-red-900 dark:bg-red-950">
        <p className="font-medium text-red-700 dark:text-red-400">Search unavailable</p>
        <p className="mt-1 text-sm text-red-600 dark:text-red-500">
          {code === 'SEARCH_PROVIDER_TIMEOUT'
            ? 'The search provider timed out. Please try again.'
            : code === 'SEARCH_PROVIDER_UNAVAILABLE' || code === 'SEARCH_PROVIDER_ERROR'
              ? 'The search provider is waking up — please try again in a few seconds.'
              : code === 'TOO_MANY_REQUESTS'
                ? 'Too many requests. Please wait a moment and try again.'
                : message}
        </p>
      </div>
    )
  }

  if (data.results.length === 0) {
    return (
      <div className="mt-12 text-center">
        <p className="text-sm text-[var(--muted)]">No results found for <strong className="text-[var(--fg)]">{q}</strong>.</p>
        <p className="mt-1 text-xs text-[var(--muted)]">Try different keywords, a different category, or a broader time range.</p>
      </div>
    )
  }

  const hasMore = data.results.length >= 10

  return (
    <div>
      <AnswerBox answers={data.answers} />
      <InfoBox infoboxes={data.infoboxes} />

      {category === 'images' && <ImageResults results={data.results} />}
      {category === 'videos' && data.results.map((r, i) => <VideoCard key={`${r.url}-${i}`} result={r} />)}
      {category === 'news' && data.results.map((r, i) => <NewsCard key={`${r.url}-${i}`} result={r} />)}
      {(category === 'general' || category === 'map' || category === 'science') &&
        data.results.map((r, i) => <ResultCard key={`${r.url}-${i}`} result={r} />)}

      <Pagination query={q} page={page} category={category} safe={safe} time_range={time_range} hasMore={hasMore} />
    </div>
  )
}

export default async function SearchPage({ searchParams }: PageProps) {
  const sp = await searchParams
  const { q, page, category, safe, time_range } = parseParams(sp)

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-3 md:px-8">
        <div className="mx-auto flex max-w-5xl items-center gap-4">
          <a href="/" className="shrink-0 text-2xl leading-none text-[var(--fg)] transition-opacity hover:opacity-80" aria-label="Zephyr Search home">
            <Wordmark />
          </a>
          <div className="flex-1 max-w-xl">
            <SearchBar initialQuery={q} initialCategory={category} />
          </div>
        </div>
      </header>

      {/* Category tabs + filters */}
      <div className="border-b border-[var(--border)] bg-[var(--bg)] px-4 md:px-8">
        <div className="mx-auto max-w-5xl">
          <Suspense>
            <CategoryTabs query={q} current={category} />
          </Suspense>
          {q && (
            <Suspense>
              <SearchFilters query={q} />
            </Suspense>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="mx-auto max-w-5xl px-4 py-6 md:px-8">
        {q && (
          <p className="mb-4 text-xs text-[var(--muted)]">
            Results for <span className="font-medium text-[var(--fg)]">{q}</span>
            {page > 1 && <span> — page {page}</span>}
          </p>
        )}
        <Suspense fallback={<ResultsSkeleton />}>
          <Results q={q} page={page} category={category} safe={safe} time_range={time_range} />
        </Suspense>
      </div>
    </div>
  )
}
