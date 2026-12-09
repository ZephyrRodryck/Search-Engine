import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center px-4">
      <h1 className="font-serif text-8xl leading-none text-[var(--fg)]">
        4<span className="italic text-[var(--accent)]">0</span>4
      </h1>
      <p className="text-[var(--muted)]">This page drifted off with the wind.</p>
      <Link href="/" className="text-sm text-[var(--accent)] hover:underline">
        Return home
      </Link>
    </div>
  )
}
