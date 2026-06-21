"""Stage 2: Score the load–carrier match 0–100."""

import json
import anthropic
from prompts import SCORE_SYSTEM, SCORE_USER
from utils import parse_json_response

client = anthropic.Anthropic()


def compute_financials(load: dict, carrier: dict) -> dict:
    distance = load["distanceMiles"]
    carrier_cost = distance * (carrier["ratePerMilUSD"] + carrier["fuelSurchargePerMileUSD"])
    margin_usd = load["shipperRateUSD"] - carrier_cost
    margin_pct = (margin_usd / load["shipperRateUSD"]) * 100
    return {
        "carrier_total_rate": round(carrier_cost, 2),
        "broker_margin_usd": round(margin_usd, 2),
        "broker_margin_pct": round(margin_pct, 1),
    }


def score(load: dict, carrier: dict, broker: dict, stage1: dict) -> dict:
    financials = compute_financials(load, carrier)
    margin_ok = financials["broker_margin_pct"] >= broker["minimumMarginPct"]
    goals_str = "; ".join(broker["goals"])

    system_msg = SCORE_SYSTEM.format(
        goals=goals_str,
        target_margin_pct=broker["targetMarginPct"],
        minimum_margin_pct=broker["minimumMarginPct"],
    )

    user_msg = SCORE_USER.format(
        stage1_json=json.dumps(stage1, indent=2),
        carrier_total_rate=financials["carrier_total_rate"],
        broker_margin_usd=financials["broker_margin_usd"],
        broker_margin_pct=financials["broker_margin_pct"],
        margin_ok=margin_ok,
    )

    response = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=1024,
        system=system_msg,
        messages=[{"role": "user", "content": user_msg}],
    )

    result = parse_json_response(response.content[0].text)
    result["_financials"] = financials
    return result
