import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Zephyr Search', template: '%s — Zephyr Search' },
  description: 'Zephyr Search — private web search powered by SearXNG.',
}

// Runs before first paint: plays the intro once per browser session; no storage or no JS means no intro.
const INTRO_SCRIPT = `try{var s=sessionStorage;document.documentElement.dataset.intro=s.getItem('zs-intro')?'skip':'play';s.setItem('zs-intro','1')}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-[var(--accent)] focus:px-3 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <main id="main">{children}</main>
      </body>
    </html>
  )
}
