import { useState } from 'react'
import type { Match } from './types'
import ScoreBadge from './ScoreBadge'

interface LoadDetailProps {
  match: Match
  onBook: (pairId: string) => void
  onUnbook: (pairId: string) => void
  onLowPriority: (pairId: string) => void
}

const freightTypeLabel: Record<string, string> = {
  dry_van: 'Dry Van',
  reefer: 'Reefer',
  flatbed: 'Flatbed',
}

const marginFitStyle: Record<string, string> = {
  strong: 'text-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-500/30',
  acceptable: 'text-blue-400 bg-blue-500/10 ring-1 ring-blue-500/30',
  thin: 'text-amber-400 bg-amber-500/10 ring-1 ring-amber-500/30',
  negative: 'text-red-400 bg-red-500/10 ring-1 ring-red-500/30',
}

const laneFitStyle: Record<string, string> = {
  preferred: 'text-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-500/30',
  acceptable: 'text-blue-400 bg-blue-500/10 ring-1 ring-blue-500/30',
  poor: 'text-slate-400 bg-slate-700/30 ring-1 ring-slate-600/30',
}

function FactPill({ label, value }: { label: string; value: boolean | string }) {
  const isBool = typeof value === 'boolean'
  const ok = isBool ? value : true
  return (
    <span
      className={`
        inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full
        ${ok
          ? 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/30'
          : 'bg-red-500/10 text-red-300 ring-1 ring-red-500/30'
        }
      `}
    >
      {isBool ? (
        <span>{value ? '✓' : '✗'}</span>
      ) : null}
      {label}
    </span>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={handleCopy}
      className="shrink-0 text-xs text-slate-500 hover:text-slate-300 transition-colors px-2 py-1 rounded hover:bg-slate-700"
    >
      {copied ? '✓ Copied' : 'Copy'}
    </button>
  )
}

export default function LoadDetail({ match, onBook, onUnbook, onLowPriority }: LoadDetailProps) {
  const [activeMessage, setActiveMessage] = useState(0)
  const { loadSnapshot, carrierSnapshot, extractedFacts, financials, outreachMessages } = match

  const isBooked = match.triage === 'booked'

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6 space-y-6 max-w-3xl">

        {match.fraudRiskFlag && (
          <div className="mb-6 flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            <span className="text-red-500 text-lg leading-none mt-0.5">⚠️</span>
            <div>
              <p className="text-sm font-semibold text-red-800">Do not book — carrier failed compliance check</p>
              {match.fraudRiskReason && (
                <p className="text-xs text-red-600 mt-0.5">{match.fraudRiskReason}</p>
              )}
              <p className="text-xs text-red-500 mt-1">
                Verify carrier status at fmcsa.dot.gov before proceeding
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div>
          <div className="flex items-start justify-between gap-4 mb-1">
            <div>
              <h2 className="text-xl font-bold text-slate-100">{loadSnapshot.shipperName}</h2>
              <p className="text-slate-400 text-sm">
                {loadSnapshot.originCity}, {loadSnapshot.originState}
                {' '}→{' '}
                {loadSnapshot.destinationCity}, {loadSnapshot.destinationState}
                {' · '}{loadSnapshot.distanceMiles.toLocaleString()} mi
                {' · '}{freightTypeLabel[loadSnapshot.freightType] ?? loadSnapshot.freightType}
                {' · '}{loadSnapshot.pickupDate}
              </p>
            </div>
            <div className="shrink-0">
              <ScoreBadge score={match.matchScore} size="lg" />
            </div>
          </div>
          <p className="text-slate-300 text-sm mt-2 italic">{match.summary}</p>
        </div>

        {/* Financials card */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-900 rounded-lg p-3 ring-1 ring-slate-800">
            <div className="text-xs text-slate-500 mb-1">Shipper pays</div>
            <div className="text-lg font-bold text-slate-100">
              ${financials.shipperRateUSD.toLocaleString()}
            </div>
          </div>
          <div className="bg-slate-900 rounded-lg p-3 ring-1 ring-slate-800">
            <div className="text-xs text-slate-500 mb-1">Carrier cost</div>
            <div className="text-lg font-bold text-slate-100">
              ${financials.carrierCostUSD.toLocaleString()}
            </div>
          </div>
          <div className="bg-slate-900 rounded-lg p-3 ring-1 ring-slate-800">
            <div className="text-xs text-slate-500 mb-1">Broker margin</div>
            <div className="text-lg font-bold text-emerald-400">
              ${financials.brokerMarginUSD.toLocaleString()}
            </div>
          </div>
          <div className="bg-slate-900 rounded-lg p-3 ring-1 ring-slate-800">
            <div className="text-xs text-slate-500 mb-1">Margin %</div>
            <div className="text-lg font-bold text-emerald-400">
              {financials.brokerMarginPct.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Match quality */}
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${marginFitStyle[match.marginFit] ?? ''}`}>
            Margin: {match.marginFit}
          </span>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${laneFitStyle[match.laneFit] ?? ''}`}>
            Lane: {match.laneFit}
          </span>
          {extractedFacts.urgencyLevel && (
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              extractedFacts.urgencyLevel === 'high'
                ? 'bg-red-500/10 text-red-400 ring-1 ring-red-500/30'
                : extractedFacts.urgencyLevel === 'medium'
                ? 'bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/30'
                : 'bg-slate-700/30 text-slate-400 ring-1 ring-slate-600/30'
            }`}>
              Urgency: {extractedFacts.urgencyLevel}
            </span>
          )}
        </div>

        {/* Carrier */}
        <div className="bg-slate-900 rounded-lg p-4 ring-1 ring-slate-800 space-y-2">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Carrier</h3>
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-slate-100">{carrierSnapshot.companyName}</div>
              <div className="text-sm text-slate-400">
                {carrierSnapshot.currentLocationCity}, {carrierSnapshot.currentLocationState}
                {extractedFacts.estimatedDeadheadMiles != null && (
                  <span className="text-slate-500"> · {extractedFacts.estimatedDeadheadMiles} mi deadhead</span>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-semibold text-slate-200">{carrierSnapshot.onTimeDeliveryPct}% on-time</div>
              <div className="text-xs text-slate-500">${carrierSnapshot.ratePerMilUSD}/mi</div>
            </div>
          </div>
          {extractedFacts.reliabilityEvidence && (
            <p className="text-xs text-slate-500 italic">{extractedFacts.reliabilityEvidence}</p>
          )}
        </div>

        {/* Extracted facts pills */}
        {Object.keys(extractedFacts).length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Extracted Facts</h3>
            <div className="flex flex-wrap gap-2">
              <FactPill label="FMCSA Verified" value={extractedFacts.fmcsaVerified} />
              <FactPill label="Equipment Match" value={extractedFacts.equipmentMatch} />
              <FactPill label="Lane Preferred" value={extractedFacts.laneIsPreferred} />
              <FactPill label="Available on Pickup" value={extractedFacts.availableOnPickupDate} />
              <FactPill label="Special Reqs Met" value={extractedFacts.specialRequirementsMet} />
              <FactPill label="Carrier Reliable" value={extractedFacts.carrierReliable} />
            </div>
            {extractedFacts.laneEvidence && (
              <p className="text-xs text-slate-500 italic">Lane: {extractedFacts.laneEvidence}</p>
            )}
          </div>
        )}

        {/* Risk flags */}
        {match.riskFlags.length > 0 && (
          <div className="bg-red-950/40 rounded-lg p-4 ring-1 ring-red-500/30">
            <h3 className="text-xs font-semibold text-red-400 uppercase tracking-widest mb-2">⚠ Risk Flags</h3>
            <ul className="space-y-1">
              {match.riskFlags.map((flag, i) => (
                <li key={i} className="text-sm text-red-300">{flag}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Recommended action */}
        {match.recommendedAction && (
          <div className="bg-blue-950/40 rounded-lg p-4 ring-1 ring-blue-500/30">
            <h3 className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-1">Recommended Action</h3>
            <p className="text-sm text-blue-100">{match.recommendedAction}</p>
          </div>
        )}

        {/* Scoring reasoning */}
        {match.scoringReasoning && (
          <div className="space-y-1">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Scoring Reasoning</h3>
            <p className="text-sm text-slate-400 leading-relaxed">{match.scoringReasoning}</p>
          </div>
        )}

        {/* Outreach messages */}
        {outreachMessages.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Outreach Messages</h3>
            <div className="flex gap-2 flex-wrap">
              {outreachMessages.map((msg, i) => (
                <button
                  key={i}
                  onClick={() => setActiveMessage(i)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full transition-all ${
                    activeMessage === i
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                  }`}
                >
                  {msg.label}
                </button>
              ))}
            </div>
            <div className="bg-slate-900 rounded-lg p-4 ring-1 ring-slate-700">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-slate-200 leading-relaxed font-mono">
                  {outreachMessages[activeMessage]?.text}
                </p>
                <CopyButton text={outreachMessages[activeMessage]?.text ?? ''} />
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-800">
          {isBooked ? (
            <button
              onClick={() => onUnbook(match.pairId)}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors ring-1 ring-slate-700"
            >
              ↩ Unbook
            </button>
          ) : (
            <>
              <button
                onClick={() => onBook(match.pairId)}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                ✓ Mark Booked
              </button>
              <button
                onClick={() => onLowPriority(match.pairId)}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors ring-1 ring-slate-700"
              >
                ↓ Low Priority
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
