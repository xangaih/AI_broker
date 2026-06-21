"""Stage 1: Extract observable facts from a load–carrier pair."""

import anthropic
from prompts import EXTRACT_SYSTEM, EXTRACT_USER
from utils import parse_json_response

client = anthropic.Anthropic()


def extract(load: dict, carrier: dict, broker: dict) -> dict:
    preferred_lanes_str = ", ".join(
        f"{l['origin']}→{l['destination']}" for l in carrier["preferredLanes"]
    )
    broker_lanes_str = ", ".join(broker["preferredLanes"])
    goals_str = "; ".join(broker["goals"])

    system_msg = EXTRACT_SYSTEM.format(
        broker_name=broker["brokerName"],
        target_margin_pct=broker["targetMarginPct"],
        preferred_lanes=broker_lanes_str,
        goals=goals_str,
    )

    user_msg = EXTRACT_USER.format(
        load_id=load["loadId"],
        origin_city=load["originCity"],
        origin_state=load["originState"],
        destination_city=load["destinationCity"],
        destination_state=load["destinationState"],
        distance_miles=load["distanceMiles"],
        freight_type=load["freightType"],
        weight_lbs=load["weightLbs"],
        shipper_rate_usd=load["shipperRateUSD"],
        pickup_date=load["pickupDate"],
        delivery_deadline=load["deliveryDeadline"],
        special_requirements=load["specialRequirements"],
        notes=load["notes"],
        carrier_id=carrier["carrierId"],
        company_name=carrier["companyName"],
        fmcsa_verified=carrier["fmcsaVerified"],
        equipment_type=carrier["equipmentType"],
        current_city=carrier["currentLocationCity"],
        current_state=carrier["currentLocationState"],
        preferred_lanes=preferred_lanes_str,
        rate_per_mile=carrier["ratePerMilUSD"],
        fuel_surcharge_per_mile=carrier["fuelSurchargePerMileUSD"],
        on_time_pct=carrier["onTimeDeliveryPct"],
        available_from=carrier["availableFrom"],
        carrier_notes=carrier["notes"],
    )

    response = client.messages.create(
        model="claude-sonnet-4-5",
        max_tokens=1024,
        system=system_msg,
        messages=[{"role": "user", "content": user_msg}],
    )

    return parse_json_response(response.content[0].text)
