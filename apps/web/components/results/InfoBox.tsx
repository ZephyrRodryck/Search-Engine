import { Fragment } from 'react'
import type { Infobox } from '@/types/api'

interface Props {
  infoboxes: Infobox[]
}

export function InfoBox({ infoboxes }: Props) {
  if (infoboxes.length === 0) return null

  // Show only the first infobox to avoid overwhelming the page
  const box = infoboxes[0]!

  return (
    <aside
      aria-label={`Information about ${box.infobox}`}
      className="mb-6 max-w-2xl rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <h2 className="mb-2 text-base font-semibold text-[var(--fg)]">{box.infobox}</h2>

      {box.content && (
        <p className="mb-3 text-sm leading-relaxed text-[var(--fg)] line-clamp-4">{box.content}</p>
      )}

      {box.attributes.length > 0 && (
        <dl className="mb-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {box.attributes.slice(0, 8).map(({ label, value }) => (
            <Fragment key={label}>
              <dt className="font-medium text-[var(--fg)] whitespace-nowrap">{label}</dt>
              <dd className="text-[var(--muted)]">{value}</dd>
            </Fragment>
          ))}
        </dl>
      )}

      {box.urls.length > 0 && (
        <div className="flex flex-wrap gap-2 text-xs">
          {box.urls.slice(0, 4).map(({ title, url }) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded border border-[var(--border)] px-2 py-1 text-[var(--accent)] hover:bg-[var(--bg)] transition-colors"
            >
              {title}
            </a>
          ))}
        </div>
      )}
    </aside>
  )
}
