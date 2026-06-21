import type { Match, TriageTab } from './types'

interface TabBarProps {
  matches: Match[]
  activeTab: TriageTab
  onTabChange: (tab: TriageTab) => void
}

const TABS: { id: TriageTab; label: string; color: string; dot: string }[] = [
  { id: 'cover_now', label: 'Cover Now', color: 'text-emerald-400 border-emerald-400', dot: 'bg-emerald-400' },
  { id: 'needs_review', label: 'Needs Review', color: 'text-amber-400 border-amber-400', dot: 'bg-amber-400' },
  { id: 'low_priority', label: 'Low Priority', color: 'text-slate-400 border-slate-400', dot: 'bg-slate-400' },
  { id: 'booked', label: 'Booked', color: 'text-blue-400 border-blue-400', dot: 'bg-blue-400' },
]

export default function TabBar({ matches, activeTab, onTabChange }: TabBarProps) {
  const counts = TABS.reduce<Record<string, number>>((acc, tab) => {
    acc[tab.id] = matches.filter((m) => m.triage === tab.id).length
    return acc
  }, {})

  return (
    <div className="flex items-center gap-1 px-4 border-b border-slate-800 bg-slate-950">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all
              border-b-2 -mb-px
              ${isActive
                ? `${tab.color} bg-slate-900/50`
                : 'text-slate-500 border-transparent hover:text-slate-300 hover:bg-slate-900/30'
              }
            `}
          >
            {isActive && <span className={`w-1.5 h-1.5 rounded-full ${tab.dot}`} />}
            {tab.label}
            {counts[tab.id] > 0 && (
              <span
                className={`
                  inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold
                  ${isActive ? `${tab.dot} text-slate-950` : 'bg-slate-800 text-slate-400'}
                `}
              >
                {counts[tab.id]}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
