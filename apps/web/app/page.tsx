import type { Metadata } from 'next'
import { SearchBar } from '@/components/search/SearchBar'
import { Intro } from '@/components/brand/Intro'
import { Wordmark } from '@/components/brand/Wordmark'

export const metadata: Metadata = {
  description: 'Search the web privately with Zephyr Search.',
}

const SHORTCUTS = [
  { label: 'General', category: 'general' },
  { label: 'News', category: 'news' },
  { label: 'Images', category: 'images' },
  { label: 'Videos', category: 'videos' },
]

const PRINCIPLES = [
  { title: 'No profiles', body: 'No accounts, no ad profile built from your searches.' },
  { title: 'No ads', body: 'Results ranked by relevance, not by who paid.' },
  { title: 'Many engines', body: 'Bing, Brave, DuckDuckGo, Mojeek and Wikipedia, merged.' },
]

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col px-4">
      <Intro />

      <div className="flex flex-1 flex-col items-center justify-center pb-16 pt-20">
        <div className="zs-rise w-full max-w-2xl">
          <div className="mb-10 text-center">
            <p className="mb-7 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1 pl-1 pr-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[var(--accent-fg)]">Private</span>
              Search without being watched
            </p>
            <h1 className="text-6xl leading-[0.95] text-[var(--fg)] sm:text-7xl md:text-8xl">
              <Wordmark />
            </h1>
            <p className="mx-auto mt-5 max-w-md text-base text-[var(--muted)]">
              A light wind through the web. Fast, ad-free results from many engines at once.
            </p>
          </div>

          <SearchBar autoFocus />

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {SHORTCUTS.map(({ label, category }) => (
              <a
                key={category}
                href={`/search?q=&category=${category}`}
                className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-1.5 text-sm text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)]"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>

      <footer className="mx-auto w-full max-w-4xl border-t border-[var(--border)] py-8">
        <ol className="grid gap-6 sm:grid-cols-3">
          {PRINCIPLES.map(({ title, body }, i) => (
            <li key={title} className="flex gap-3">
              <span className="font-mono text-xs text-[var(--accent)]">0{i + 1}</span>
              <div>
                <p className="text-sm font-medium text-[var(--fg)]">{title}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </footer>
    </div>
  )
}
