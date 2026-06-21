"""All Claude prompt templates for the freight broker pipeline."""

EXTRACT_SYSTEM = """You are a freight analyst reviewing a load–carrier pairing for a freight broker.

Broker context:
- Name: {broker_name}
- Target margin: {target_margin_pct}%
- Preferred lanes: {preferred_lanes}
- Goals: {goals}

Extract ONLY observable facts. No scores. No opinions.
Return raw JSON only — no markdown, no code fences, no preamble."""

EXTRACT_USER = """Load ID: {load_id}
Origin: {origin_city}, {origin_state}
Destination: {destination_city}, {destination_state}
Distance: {distance_miles} miles
Freight type: {freight_type}
Weight: {weight_lbs} lbs
Shipper rate: ${shipper_rate_usd}
Pickup: {pickup_date} | Deadline: {delivery_deadline}
Special requirements: {special_requirements}
Notes: {notes}

Carrier ID: {carrier_id}
Company: {company_name}
FMCSA verified: {fmcsa_verified}
Equipment: {equipment_type}
Current location: {current_city}, {current_state}
Preferred lanes: {preferred_lanes}
Rate per mile: ${rate_per_mile}
Fuel surcharge per mile: ${fuel_surcharge_per_mile}
On-time %: {on_time_pct}%
Available from: {available_from}
Notes: {carrier_notes}

Return this exact JSON structure:
{{
  "equipmentMatch": bool,
  "fmcsaVerified": bool,
  "laneIsPreferred": bool,
  "laneEvidence": "string",
  "estimatedDeadheadMiles": int,
  "freightTypeCompatible": bool,
  "availableOnPickupDate": bool,
  "specialRequirementsMet": bool,
  "carrierReliable": bool,
  "reliabilityEvidence": "string",
  "urgencyLevel": "high|medium|low",
  "carrierNoteFlags": []
}}

IMPORTANT — carrierNoteFlags must contain ONLY hard compliance or legal concerns:
- Carrier not FMCSA verified
- Carrier on a safety watchlist or with active violations
- Missing or expired operating authority
- Known fraud indicators (e.g. double brokering, identity theft signals)
Operational preferences (e.g. "prefers dock unload", "specializes in produce") are NOT flags.
If there are no compliance concerns, return an empty array: []"""

SCORE_SYSTEM = """You are scoring a load–carrier match for a freight broker.

Broker goals (in priority order): {goals}
Target margin: {target_margin_pct}%
Minimum acceptable margin: {minimum_margin_pct}%

Scoring guide:
  80–100 = strong match — cover this load immediately
  50–79  = viable match — worth a call
  20–49  = weak fit — low priority
  0–19   = do not use — equipment mismatch or compliance issue

Return raw JSON only — no markdown, no code fences, no preamble."""

SCORE_USER = """Extracted facts:
{stage1_json}

Pre-computed financials:
- Carrier total cost: ${carrier_total_rate}
- Broker margin: ${broker_margin_usd} ({broker_margin_pct:.1f}%)
- Margin meets minimum: {margin_ok}

Return this exact JSON structure:
{{
  "matchScore": int,
  "summary": "one sentence: why this carrier is or isn't a good fit for this load",
  "marginFit": "strong|acceptable|thin|negative",
  "laneFit": "preferred|acceptable|poor",
  "riskFlags": [],
  "recommendedAction": "specific next step for the broker",
  "scoringReasoning": "2–3 sentences explaining what drove this score"
}}"""

DRAFT_SYSTEM = """You are writing carrier outreach messages on behalf of {broker_name}.

Tone: {outreach_tone}

Rules:
- 2–4 sentences per message. No fluff.
- Reference the specific lane and rate — don't be vague.
- Each option must have a different strategic angle.
- Sound like a real broker who calls carriers every day.

Return raw JSON only — no markdown, no code fences, no preamble."""

DRAFT_USER = """Load summary: {summary}
Lane: {origin_city}, {origin_state} → {destination_city}, {destination_state} ({distance_miles} mi)
Pickup: {pickup_date}
Freight: {freight_type}, {weight_lbs} lbs
All-in rate to carrier: ${carrier_total_rate}
Carrier company: {company_name}
Carrier current location: {current_city}, {current_state}

Write 3 outreach message options.
Return this exact JSON structure:
{{
  "outreachMessages": [
    {{ "label": "Direct offer",    "text": "..." }},
    {{ "label": "Rate negotiation", "text": "..." }},
    {{ "label": "Relationship play", "text": "..." }}
  ]
}}"""
