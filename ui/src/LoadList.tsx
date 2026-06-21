import type { Match, TriageTab } from './types'
import LoadCard from './LoadCard'

interface LoadListProps {
  matches: Match[]
  activeTab: TriageTab
  selectedId: string | null
  onSelect: (pairId: string) => void
}

export default function LoadList({ matches, activeTab, selectedId, onSelect }: LoadListProps) {
  const filtered = matches
    .filter((m) => m.triage === activeTab)
    .sort((a, b) => b.matchScore - a.matchScore)

  if (filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-600 gap-2 px-8 text-center">
        <svg className="w-10 h-10 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <p className="text-sm">No matches in this bucket</p>
        <p className="text-xs">Run the pipeline to generate matches.</p>
      </div>
    )
  }

  return (
    <div className="overflow-y-auto h-full">
      {filtered.map((match) => (
        <LoadCard
          key={match.pairId}
          match={match}
          isSelected={selectedId === match.pairId}
          onClick={() => onSelect(match.pairId)}
        />
      ))}
    </div>
  )
}
