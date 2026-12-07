import type { Metadata } from 'next'
import { SearchBar } from '@/components/search/SearchBar'

export const metadata: Metadata = {
  title: 'Search Engine',
  description: 'Search the web with your personal search engine.',
}

const SHORTCUTS = [
  { label: 'General', category: 'general' },
  { label: 'News', category: 'news' },
  { label: 'Images', category: 'images' },
  { label: 'Videos', category: 'videos' },
]

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 pb-32">
      <div className="w-full max-w-xl">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-[var(--fg)]">
            Search Engine
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Private search, powered by SearXNG
          </p>
        </div>

        <SearchBar autoFocus />

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {SHORTCUTS.map(({ label, category }) => (
            <a
              key={category}
              href={`/search?q=&category=${category}`}
              className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
            >
              {label}
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
