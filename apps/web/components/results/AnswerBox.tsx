interface Props {
  answers: string[]
}

export function AnswerBox({ answers }: Props) {
  if (answers.length === 0) return null

  return (
    <section aria-label="Direct answers" className="mb-6 max-w-2xl rounded-xl border border-[var(--accent)] bg-[var(--surface)] p-4">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
        Answer
      </h2>
      <ul className="space-y-1">
        {answers.map((a, i) => (
          <li key={i} className="text-sm leading-relaxed text-[var(--fg)]">
            {a}
          </li>
        ))}
      </ul>
    </section>
  )
}
