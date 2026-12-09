'use client'

import { useEffect } from 'react'
import { Wordmark } from './Wordmark'

// Measured from navigation start, so slow loads get no extra wait.
const MIN_VISIBLE_MS = 700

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
      <p className="zs-intro__mark text-3xl font-semibold tracking-tight text-[var(--fg)]">
        <Wordmark />
      </p>
      <div className="zs-intro__track">
        <div className="zs-intro__bar" />
      </div>
    </div>
  )
}
