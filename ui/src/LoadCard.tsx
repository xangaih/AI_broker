import type { Match } from './types'
import ScoreBadge from './ScoreBadge'

interface LoadCardProps {
  match: Match
  isSelected: boolean
  onClick: () => void
}

const freightTypeLabel: Record<string, string> = {
  dry_van: 'Dry Van',
  reefer: 'Reefer',
  flatbed: 'Flatbed',
}

const marginFitColor: Record<string, string> = {
  strong: 'text-emerald-400',
  acceptable: 'text-blue-400',
  thin: 'text-amber-400',
  negative: 'text-red-400',
}

export default function LoadCard({ match, isSelected, onClick }: LoadCardProps) {
  const { loadSnapshot, carrierSnapshot, matchScore, financials, marginFit, riskFlags } = match
  const originAbbr = loadSnapshot.originCity.slice(0, 3).toUpperCase()
  const destAbbr = loadSnapshot.destinationCity.slice(0, 3).toUpperCase()
  const lane = `${originAbbr} → ${destAbbr}`

  return (
    <button
      onClick={onClick}
      className={`
        w-full text-left px-4 py-3 border-b border-slate-800/60 transition-all
        ${isSelected
          ? 'bg-slate-800 border-l-2 border-l-blue-500'
          : 'hover:bg-slate-900/60 border-l-2 border-l-transparent'
        }
      `}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ScoreBadge score={matchScore} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs text-slate-500">{match.loadId}</span>
              {riskFlags.length > 0 && (
                <span className="text-amber-400 text-xs">⚠</span>
              )}
              {match.fraudRiskFlag && (
                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-red-100 text-red-700">
                  ⚠️ Compliance risk
                </span>
              )}
            </div>
            <div className="font-semibold text-sm text-slate-100 truncate">{lane}</div>
            <div className="text-xs text-slate-500 truncate">{carrierSnapshot.companyName}</div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className={`text-sm font-semibold ${marginFitColor[marginFit] ?? 'text-slate-400'}`}>
            {financials.brokerMarginPct.toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500">
            {freightTypeLabel[loadSnapshot.freightType] ?? loadSnapshot.freightType}
          </div>
          <div className="text-xs text-slate-600">{loadSnapshot.pickupDate}</div>
        </div>
      </div>
    </button>
  )
}
