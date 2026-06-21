interface ScoreBadgeProps {
  score: number
  size?: 'sm' | 'md' | 'lg'
}

export default function ScoreBadge({ score, size = 'md' }: ScoreBadgeProps) {
  const color =
    score >= 75
      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
      : score >= 50
      ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
      : 'bg-red-500/20 text-red-300 ring-1 ring-red-500/40'

  const sizeClass =
    size === 'lg'
      ? 'text-2xl font-bold px-4 py-2 min-w-[4rem]'
      : size === 'sm'
      ? 'text-xs font-semibold px-2 py-0.5 min-w-[2rem]'
      : 'text-sm font-bold px-2.5 py-1 min-w-[2.75rem]'

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-mono ${color} ${sizeClass}`}
    >
      {score}
    </span>
  )
}
