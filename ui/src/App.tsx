import { useCallback, useEffect, useRef, useState } from 'react'
import type { Match, PipelineStatus, TriageTab } from './types'
import TabBar from './TabBar'
import LoadList from './LoadList'
import LoadDetail from './LoadDetail'

const API = ''

async function fetchMatches(): Promise<Match[]> {
  const res = await fetch(`${API}/matches`)
  if (!res.ok) throw new Error('Failed to fetch matches')
  return res.json()
}

async function fetchStatus(): Promise<PipelineStatus> {
  const res = await fetch(`${API}/status`)
  if (!res.ok) throw new Error('Failed to fetch status')
  return res.json()
}

async function triggerRun(): Promise<void> {
  const res = await fetch(`${API}/run`, { method: 'POST' })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body?.detail ?? 'Failed to start pipeline')
  }
}

export default function App() {
  const [matches, setMatches] = useState<Match[]>([])
  const [activeTab, setActiveTab] = useState<TriageTab>('cover_now')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [status, setStatus] = useState<PipelineStatus | null>(null)
  const [runError, setRunError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const loadMatches = useCallback(async () => {
    try {
      const data = await fetchMatches()
      setMatches(data)
      setLoading(false)
    } catch {
      setLoading(false)
    }
  }, [])

  const pollStatus = useCallback(async () => {
    try {
      const s = await fetchStatus()
      setStatus(s)
      if (!s.running) {
        if (pollRef.current) {
          clearInterval(pollRef.current)
          pollRef.current = null
        }
        await loadMatches()
      }
    } catch {
      // swallow
    }
  }, [loadMatches])

  useEffect(() => {
    loadMatches()
    fetchStatus().then(setStatus).catch(() => {})
  }, [loadMatches])

  const startPolling = useCallback(() => {
    if (pollRef.current) return
    pollRef.current = setInterval(pollStatus, 1000)
  }, [pollStatus])

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [])

  const handleRunPipeline = async () => {
    setRunError(null)
    try {
      await triggerRun()
      startPolling()
    } catch (e) {
      setRunError(e instanceof Error ? e.message : 'Unknown error')
    }
  }

  const handleRefresh = async () => {
    setLoading(true)
    await loadMatches()
  }

  const handleBook = async (pairId: string) => {
    try {
      await fetch(`${API}/book/${pairId}`, { method: 'POST' })
      setMatches((prev) =>
        prev.map((m) => (m.pairId === pairId ? { ...m, triage: 'booked' } : m))
      )
      setActiveTab('booked')
    } catch {
      // swallow
    }
  }

  const handleUnbook = async (pairId: string) => {
    try {
      const res = await fetch(`${API}/unbook/${pairId}`, { method: 'POST' })
      const data = await res.json()
      setMatches((prev) =>
        prev.map((m) => (m.pairId === pairId ? { ...m, triage: data.triage } : m))
      )
    } catch {
      // swallow
    }
  }

  const handleLowPriority = (pairId: string) => {
    setMatches((prev) =>
      prev.map((m) => (m.pairId === pairId ? { ...m, triage: 'low_priority' } : m))
    )
    setActiveTab('low_priority')
  }

  const selectedMatch = matches.find((m) => m.pairId === selectedId) ?? null

  const isRunning = status?.running ?? false
  const progressPct =
    status && status.total > 0
      ? Math.round((status.done / status.total) * 100)
      : 0

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">

      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 bg-slate-950 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-blue-600 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
            </svg>
          </div>
          <div>
            <h1 className="font-bold text-slate-100 leading-none">Cascade Freight Copilot</h1>
            <p className="text-xs text-slate-500 leading-none mt-0.5">AI-powered load matching</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isRunning && (
            <div className="flex items-center gap-2 text-xs text-amber-400 bg-amber-500/10 ring-1 ring-amber-500/30 px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              {status && status.total > 0
                ? `${status.done}/${status.total} · ${progressPct}%`
                : 'Starting...'}
            </div>
          )}
          {runError && (
            <span className="text-xs text-red-400 bg-red-500/10 px-3 py-1.5 rounded-full ring-1 ring-red-500/30">
              {runError}
            </span>
          )}

          <button
            onClick={handleRefresh}
            disabled={loading || isRunning}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors ring-1 ring-slate-700 disabled:opacity-50"
          >
            ↻ Refresh
          </button>

          <button
            onClick={handleRunPipeline}
            disabled={isRunning}
            className={`
              px-4 py-1.5 text-sm font-semibold rounded-lg transition-all
              ${isRunning
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
              }
            `}
          >
            {isRunning ? 'Running...' : '▶ Run Pipeline'}
          </button>
        </div>
      </header>

      {/* Progress bar */}
      {isRunning && status && status.total > 0 && (
        <div className="h-0.5 bg-slate-800 shrink-0">
          <div
            className="h-full bg-blue-500 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Pipeline status text */}
      {isRunning && status?.progress && (
        <div className="px-4 py-1.5 bg-slate-900/80 border-b border-slate-800 shrink-0">
          <p className="text-xs text-slate-500 font-mono truncate">{status.progress}</p>
        </div>
      )}

      {/* Tabs */}
      <TabBar matches={matches} activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel — load list */}
        <div className="w-72 shrink-0 border-r border-slate-800 flex flex-col">
          {loading ? (
            <div className="flex items-center justify-center h-full text-slate-600 text-sm gap-2">
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Loading...
            </div>
          ) : (
            <LoadList
              matches={matches}
              activeTab={activeTab}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          )}
        </div>

        {/* Right panel — detail */}
        <div className="flex-1 overflow-hidden">
          {selectedMatch ? (
            <LoadDetail
              match={selectedMatch}
              onBook={handleBook}
              onUnbook={handleUnbook}
              onLowPriority={handleLowPriority}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-600 gap-3">
              <svg className="w-12 h-12 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                  d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
              </svg>
              <p className="text-sm">Select a match to view details</p>
              {matches.length === 0 && !loading && (
                <p className="text-xs text-center max-w-xs">
                  No matches yet. Click <span className="text-blue-400 font-medium">Run Pipeline</span> to score all load–carrier pairs.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
