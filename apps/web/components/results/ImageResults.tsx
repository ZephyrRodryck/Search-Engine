'use client'

import { useState } from 'react'
import { formatDomain } from '@/lib/utils'
import type { SearchResult } from '@/types/api'

function ImageCard({ result }: { result: SearchResult }) {
  const [imgError, setImgError] = useState(false)
  const thumbnailUrl = result.thumbnail_src ?? result.img_src
  const domain = formatDomain(result.url)

  return (
    <article className="group break-inside-avoid mb-3">
      <a
        href={result.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${result.title} — ${domain}`}
      >
        {thumbnailUrl && !imgError ? (
          <div className="overflow-hidden rounded-lg bg-[var(--surface)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnailUrl}
              alt={result.title}
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full object-cover transition-opacity duration-200 group-hover:opacity-90"
            />
          </div>
        ) : (
          // Fallback when no thumbnail or image failed to load
          <div
            className="flex h-32 w-full items-center justify-center rounded-lg bg-[var(--surface)] text-[var(--muted)]"
            aria-hidden="true"
          >
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-5-5L5 21" />
            </svg>
          </div>
        )}
        <div className="mt-1.5 px-0.5">
          <p className="line-clamp-2 text-xs font-medium text-[var(--fg)] group-hover:text-[var(--accent)]">
            {result.title}
          </p>
          <p className="mt-0.5 text-xs text-[var(--muted)]">{domain}</p>
        </div>
      </a>
    </article>
  )
}

export function ImageResults({ results }: { results: SearchResult[] }) {
  if (results.length === 0) return null

  const hasRealImages = results.some((r) => r.img_src || r.thumbnail_src)

  return (
    <div>
      {!hasRealImages && (
        <p className="mb-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--muted)]">
          Image thumbnails are not available for this query. Results are shown as links.
        </p>
      )}
      <div
        className="columns-2 gap-3 sm:columns-3 md:columns-4 lg:columns-5"
        role="list"
        aria-label="Image results"
      >
        {results.map((r, i) => (
          <div key={`${r.url}-${i}`} role="listitem">
            <ImageCard result={r} />
          </div>
        ))}
      </div>
    </div>
  )
}
