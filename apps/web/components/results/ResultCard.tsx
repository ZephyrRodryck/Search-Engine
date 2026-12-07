import { formatDomain, formatDate } from '@/lib/utils'
import type { SearchResult } from '@/types/api'

export function ResultCard({ result }: { result: SearchResult }) {
  const domain = formatDomain(result.url)

  return (
    <article className="max-w-2xl py-5 border-b border-[var(--border)] last:border-0">
      <div className="mb-1 flex items-center gap-1 text-xs text-[var(--muted)]">
        <span>{domain}</span>
        {result.engine && <span aria-hidden="true">·</span>}
        {result.engine && <span>{result.engine}</span>}
      </div>
      <a
        href={result.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group block"
      >
        <h2 className="text-lg font-medium text-[var(--accent)] group-hover:underline line-clamp-2">
          {result.title}
        </h2>
      </a>
      {result.content && (
        <p className="mt-1 text-sm leading-relaxed text-[var(--fg)] line-clamp-3">
          {result.content}
        </p>
      )}
      <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
        {result.published_date && <span>{formatDate(result.published_date)}</span>}
        {result.score !== null && <span>Score: {result.score.toFixed(2)}</span>}
      </div>
    </article>
  )
}
