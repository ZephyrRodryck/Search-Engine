'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { SearchCategory } from '@/types/api'

const TABS: { label: string; value: SearchCategory }[] = [
  { label: 'General', value: 'general' },
  { label: 'Images', value: 'images' },
  { label: 'Videos', value: 'videos' },
  { label: 'News', value: 'news' },
  { label: 'Map', value: 'map' },
  { label: 'Science', value: 'science' },
]

interface Props {
  query: string
  current: SearchCategory
}

export function CategoryTabs({ query, current }: Props) {
  const sp = useSearchParams()
  const safe = sp.get('safe') ?? '1'

  return (
    <nav aria-label="Search categories" className="border-b border-[var(--border)]">
      <ul className="flex overflow-x-auto scrollbar-none gap-0" role="tablist">
        {TABS.map(({ label, value }) => {
          const isActive = value === current
          const href = `/search?q=${encodeURIComponent(query)}&category=${value}&safe=${safe}&page=1`
          return (
            <li key={value} role="presentation">
              <Link
                href={href}
                role="tab"
                aria-selected={isActive}
                className={`inline-flex items-center whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-[var(--accent)] text-[var(--accent)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--fg)]'
                }`}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
