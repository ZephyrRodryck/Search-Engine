import { describe, it, expect, vi, afterEach } from 'vitest'
import { render } from '@testing-library/react'
import { Intro } from '@/components/brand/Intro'

afterEach(() => {
  vi.useRealTimers()
  delete document.documentElement.dataset.intro
})

describe('Intro', () => {
  it('is hidden from assistive technology', () => {
    const { container } = render(<Intro />)
    expect(container.querySelector('.zs-intro')).toHaveAttribute('aria-hidden', 'true')
  })

  it('marks the intro done once the minimum display time has passed', () => {
    vi.useFakeTimers()
    document.documentElement.dataset.intro = 'play'
    render(<Intro />)
    vi.advanceTimersByTime(2000)
    expect(document.documentElement.dataset.intro).toBe('done')
  })

  it('leaves a skipped intro alone', () => {
    vi.useFakeTimers()
    document.documentElement.dataset.intro = 'skip'
    render(<Intro />)
    vi.advanceTimersByTime(1000)
    expect(document.documentElement.dataset.intro).toBe('skip')
  })
})
