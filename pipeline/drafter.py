"""Stage 3: Draft carrier outreach messages."""

import anthropic
from prompts import DRAFT_SYSTEM, DRAFT_USER
from utils import parse_json_response

client = anthropic.Anthropic()


def draft(load: dict, carrier: dict, broker: dict, stage1: dict, stage2: dict) -> dict:
    financials = stage2["_financials"]

    system_msg = DRAFT_SYSTEM.format(
        broker_name=broker["brokerName"],
        outreach_tone=broker["outreachTone"],
    )

    user_msg = DRAFT_USER.format(
        summary=stage2["summary"],
        origin_city=load["originCity"],
        origin_state=load["originState"],
        destination_city=load["destinationCity"],
        destination_state=load["destinationState"],
        distance_miles=load["distanceMiles"],
        pickup_date=load["pickupDate"],
        freight_type=load["freightType"],
        weight_lbs=load["weightLbs"],
        carrier_total_rate=financials["carrier_total_rate"],
        company_name=carrier["companyName"],
        current_city=carrier["currentLocationCity"],
        current_state=carrier["currentLocationState"],
    )

    response = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=1024,
        system=system_msg,
        messages=[{"role": "user", "content": user_msg}],
    )

    return parse_json_response(response.content[0].text)
