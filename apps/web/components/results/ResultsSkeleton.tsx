export function ResultsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading results" className="animate-pulse space-y-6 max-w-2xl">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="border-b border-[var(--border)] pb-6">
          <div className="mb-2 h-3 w-28 rounded bg-[var(--surface)]" />
          <div className="mb-2 h-5 w-4/5 rounded bg-[var(--surface)]" />
          <div className="mb-1 h-3.5 w-full rounded bg-[var(--surface)]" />
          <div className="h-3.5 w-3/4 rounded bg-[var(--surface)]" />
        </div>
      ))}
    </div>
  )
}
