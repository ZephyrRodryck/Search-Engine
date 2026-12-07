import { formatDomain, formatDate } from '@/lib/utils'
import type { SearchResult } from '@/types/api'

export function NewsCard({ result }: { result: SearchResult }) {
  const domain = formatDomain(result.url)

  return (
    <article className="max-w-2xl py-4 border-b border-[var(--border)] last:border-0">
      <div className="flex items-center gap-2 text-xs text-[var(--muted)] mb-1">
        <span className="font-medium">{domain}</span>
        {result.published_date && (
          <>
            <span aria-hidden="true">·</span>
            <time dateTime={result.published_date}>{formatDate(result.published_date)}</time>
          </>
        )}
      </div>
      <a
        href={result.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group block"
      >
        <h2 className="text-base font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] line-clamp-2">
          {result.title}
        </h2>
      </a>
      {result.content && (
        <p className="mt-1 text-sm text-[var(--muted)] line-clamp-2">{result.content}</p>
      )}
    </article>
  )
}
