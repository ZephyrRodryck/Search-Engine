'use client'

import { useEffect } from 'react'

// Long enough for the word roll to land; measured from navigation start, so slow loads get no extra wait.
const MIN_VISIBLE_MS = 1700

const ROLL = ['web', 'news', 'images', 'videos']

export function Intro() {
  useEffect(() => {
    const root = document.documentElement
    if (root.dataset.intro !== 'play') return
    const id = setTimeout(() => {
      root.dataset.intro = 'done'
    }, Math.max(0, MIN_VISIBLE_MS - performance.now()))
    return () => clearTimeout(id)
  }, [])

  return (
    <div className="zs-intro" aria-hidden="true">
      <p className="zs-intro__mark font-serif text-5xl leading-none tracking-[-0.02em] text-[var(--fg)] sm:text-7xl">
        Zephyr
        <span className="zs-intro__slot">
          <span className="zs-intro__reel">
            {ROLL.map((w) => (
              <span key={w}>{w}</span>
            ))}
            <span className="italic text-[var(--accent)]">Search</span>
          </span>
        </span>
      </p>
      <div className="zs-intro__foot font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
        <span>Private web search</span>
        <div className="zs-intro__track">
          <div className="zs-intro__bar" />
        </div>
      </div>
    </div>
  )
}
