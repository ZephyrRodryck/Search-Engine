'use client'

import { useState } from 'react'
import { formatDomain, formatDate } from '@/lib/utils'
import type { SearchResult } from '@/types/api'

function PlayIcon() {
  return (
    <svg className="h-8 w-8 text-white drop-shadow" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}

export function VideoCard({ result }: { result: SearchResult }) {
  const [thumbError, setThumbError] = useState(false)
  const domain = formatDomain(result.url)
  const hasThumbnail = result.thumbnail && !thumbError

  return (
    <article className="max-w-2xl py-4 border-b border-[var(--border)] last:border-0">
      <div className="flex items-center gap-2 text-xs text-[var(--muted)] mb-2">
        <span className="font-medium">{domain}</span>
        {result.engine && <><span aria-hidden="true">·</span><span>{result.engine}</span></>}
        {result.published_date && (
          <><span aria-hidden="true">·</span><time dateTime={result.published_date}>{formatDate(result.published_date)}</time></>
        )}
        {result.duration && (
          <><span aria-hidden="true">·</span><span>{result.duration}</span></>
        )}
      </div>
      <a
        href={result.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex gap-3"
      >
        <div className="relative flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--surface)]">
          {hasThumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={result.thumbnail!}
              alt=""
              loading="lazy"
              onError={() => setThumbError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-[var(--muted)]" aria-hidden="true">
              <svg className="h-8 w-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          )}
          {hasThumbnail && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
              <PlayIcon />
            </div>
          )}
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-medium text-[var(--accent)] group-hover:underline line-clamp-2">
            {result.title}
          </h2>
          {result.content && (
            <p className="mt-1 text-sm text-[var(--muted)] line-clamp-2">{result.content}</p>
          )}
        </div>
      </a>
    </article>
  )
}
