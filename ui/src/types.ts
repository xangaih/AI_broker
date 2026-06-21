export type TriageTab = 'cover_now' | 'needs_review' | 'low_priority' | 'booked' | 'do_not_use'

export type MarginFit = 'strong' | 'acceptable' | 'thin' | 'negative'

export type LaneFit = 'preferred' | 'acceptable' | 'poor'

export interface Financials {
  shipperRateUSD: number
  carrierCostUSD: number
  brokerMarginUSD: number
  brokerMarginPct: number
}

export interface OutreachMessage {
  label: string
  text: string
}

export interface ExtractedFacts {
  equipmentMatch: boolean
  fmcsaVerified: boolean
  laneIsPreferred: boolean
  laneEvidence: string
  estimatedDeadheadMiles: number
  freightTypeCompatible: boolean
  availableOnPickupDate: boolean
  specialRequirementsMet: boolean
  carrierReliable: boolean
  reliabilityEvidence: string
  urgencyLevel: 'high' | 'medium' | 'low'
  carrierNoteFlags: string[]
}

export interface LoadSnapshot {
  shipperName: string
  originCity: string
  originState: string
  destinationCity: string
  destinationState: string
  distanceMiles: number
  freightType: string
  pickupDate: string
}

export interface CarrierSnapshot {
  companyName: string
  currentLocationCity: string
  currentLocationState: string
  onTimeDeliveryPct: number
  ratePerMilUSD: number
}

export interface Match {
  pairId: string
  loadId: string
  carrierId: string
  matchScore: number
  triage: TriageTab
  summary: string
  marginFit: MarginFit
  laneFit: LaneFit
  riskFlags: string[]
  fraudRiskFlag: boolean
  fraudRiskReason: string
  recommendedAction: string
  scoringReasoning: string
  financials: Financials
  outreachMessages: OutreachMessage[]
  extractedFacts: ExtractedFacts
  loadSnapshot: LoadSnapshot
  carrierSnapshot: CarrierSnapshot
}

export interface PipelineStatus {
  running: boolean
  progress: string
  done: number
  total: number
  error: string | null
}
