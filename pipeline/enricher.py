"""Stage 4: Pure Python enrichment — no AI. Assigns triage bucket, computes final record."""


def _compute_fraud_risk(stage1: dict) -> bool:
    """
    Flag the match as a fraud risk if:
    - Carrier is not FMCSA verified, OR
    - Stage 1 returned hard compliance flags (not operational preferences)
    No API call — pure deterministic Python.
    """
    not_verified = not stage1.get('fmcsaVerified', True)
    has_compliance_flags = len(stage1.get('carrierNoteFlags', [])) > 0
    return not_verified or has_compliance_flags


def _compute_fraud_reason(stage1: dict) -> str:
    """Return a human-readable reason string, or empty string if no risk."""
    reasons = []
    if not stage1.get('fmcsaVerified', True):
        reasons.append('Carrier is not FMCSA verified')
    flags = stage1.get('carrierNoteFlags', [])
    if flags:
        reasons.append(f'Compliance flags: {", ".join(flags)}')
    return ' · '.join(reasons)


def assign_triage(match_score: int, risk_flags: list) -> str:
    if len(risk_flags) > 0:
        return "needs_review"
    if match_score >= 75:
        return "cover_now"
    elif match_score >= 50:
        return "needs_review"
    elif match_score >= 25:
        return "low_priority"
    else:
        return "do_not_use"


def compute_margin(load: dict, carrier: dict) -> dict:
    distance = load["distanceMiles"]
    carrier_cost = distance * (carrier["ratePerMilUSD"] + carrier["fuelSurchargePerMileUSD"])
    margin_usd = load["shipperRateUSD"] - carrier_cost
    margin_pct = (margin_usd / load["shipperRateUSD"]) * 100
    return {
        "shipperRateUSD": load["shipperRateUSD"],
        "carrierCostUSD": round(carrier_cost, 2),
        "brokerMarginUSD": round(margin_usd, 2),
        "brokerMarginPct": round(margin_pct, 1),
    }


def enrich(load: dict, carrier: dict, stage1: dict, stage2: dict, stage3: dict) -> dict:
    match_score = stage2["matchScore"]
    risk_flags = stage2.get("riskFlags", [])
    triage = assign_triage(match_score, risk_flags)
    financials = compute_margin(load, carrier)

    # Strip internal key used by scorer
    stage2_clean = {k: v for k, v in stage2.items() if k != "_financials"}

    return {
        "loadId": load["loadId"],
        "carrierId": carrier["carrierId"],
        "matchScore": match_score,
        "triage": triage,
        "summary": stage2["summary"],
        "marginFit": stage2["marginFit"],
        "laneFit": stage2["laneFit"],
        "riskFlags": risk_flags,
        "recommendedAction": stage2["recommendedAction"],
        "scoringReasoning": stage2["scoringReasoning"],
        "financials": financials,
        "outreachMessages": stage3["outreachMessages"],
        "extractedFacts": stage1,
        # ── Fraud vetting — pure Python, no API call ─────────────────────
        "fraudRiskFlag": _compute_fraud_risk(stage1),
        "fraudRiskReason": _compute_fraud_reason(stage1),
        "loadSnapshot": {
            "shipperName": load["shipperName"],
            "originCity": load["originCity"],
            "originState": load["originState"],
            "destinationCity": load["destinationCity"],
            "destinationState": load["destinationState"],
            "distanceMiles": load["distanceMiles"],
            "freightType": load["freightType"],
            "pickupDate": load["pickupDate"],
        },
        "carrierSnapshot": {
            "companyName": carrier["companyName"],
            "currentLocationCity": carrier["currentLocationCity"],
            "currentLocationState": carrier["currentLocationState"],
            "onTimeDeliveryPct": carrier["onTimeDeliveryPct"],
            "ratePerMilUSD": carrier["ratePerMilUSD"],
        },
    }


def error_record(load: dict, carrier: dict, error: Exception) -> dict:
    return {
        "loadId": load["loadId"],
        "carrierId": carrier["carrierId"],
        "matchScore": 0,
        "triage": "do_not_use",
        "summary": f"Pipeline error: {str(error)}",
        "marginFit": "negative",
        "laneFit": "poor",
        "riskFlags": [f"Pipeline error: {str(error)}"],
        "recommendedAction": "Check pipeline logs and retry.",
        "scoringReasoning": "This record failed during processing.",
        "financials": compute_margin(load, carrier),
        "outreachMessages": [],
        "extractedFacts": {},
        "loadSnapshot": {
            "shipperName": load["shipperName"],
            "originCity": load["originCity"],
            "originState": load["originState"],
            "destinationCity": load["destinationCity"],
            "destinationState": load["destinationState"],
            "distanceMiles": load["distanceMiles"],
            "freightType": load["freightType"],
            "pickupDate": load["pickupDate"],
        },
        "carrierSnapshot": {
            "companyName": carrier["companyName"],
            "currentLocationCity": carrier["currentLocationCity"],
            "currentLocationState": carrier["currentLocationState"],
            "onTimeDeliveryPct": carrier["onTimeDeliveryPct"],
            "ratePerMilUSD": carrier["ratePerMilUSD"],
        },
    }
