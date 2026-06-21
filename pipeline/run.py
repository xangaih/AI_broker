"""
Pipeline entry point.
Processes all load–carrier pairs in parallel using ThreadPoolExecutor.

Usage:
  python run.py --loads ../data/loads.json \
                --carriers ../data/carriers.json \
                --broker ../data/broker.json \
                --out output.json
"""

import argparse
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(dotenv_path=Path(__file__).parent.parent / ".env")

from extractor import extract
from scorer import score
from drafter import draft
from enricher import enrich, error_record

MAX_WORKERS = 5


def get_compatible_carriers(load: dict, carriers: list) -> list:
    """Pre-filter before calling AI — saves tokens and avoids useless pairs."""
    return [
        c for c in carriers
        if c["equipmentType"] == load["freightType"]
        and c["fmcsaVerified"] is True
        and c["availableFrom"] <= load["pickupDate"]
    ]


def process_pair(load: dict, carrier: dict, broker: dict, index: int, total: int):
    pair_id = f"{load['loadId']}_{carrier['carrierId']}"
    print(f"[{index}/{total}] Processing {pair_id}...", flush=True)
    try:
        stage1 = extract(load, carrier, broker)
        stage2 = score(load, carrier, broker, stage1)
        stage3 = draft(load, carrier, broker, stage1, stage2)
        result = enrich(load, carrier, stage1, stage2, stage3)
        print(f"  ✓ {pair_id} — score {result['matchScore']} ({result['triage']})", flush=True)
        return pair_id, result
    except Exception as e:
        print(f"  ✗ {pair_id} failed: {e}", flush=True)
        return pair_id, error_record(load, carrier, e)


def run_pipeline(loads_path: str, carriers_path: str, broker_path: str, out_path: str):
    with open(loads_path) as f:
        loads = json.load(f)
    with open(carriers_path) as f:
        carriers = json.load(f)
    with open(broker_path) as f:
        broker = json.load(f)

    pairs = []
    for load in loads:
        compatible = get_compatible_carriers(load, carriers)
        for carrier in compatible:
            pairs.append((load, carrier))

    total = len(pairs)
    print(f"Found {total} load–carrier pairs to process.", flush=True)

    if total == 0:
        print("No compatible pairs found. Check equipment types and FMCSA status.", flush=True)
        with open(out_path, "w") as f:
            json.dump({}, f, indent=2)
        return

    # Load existing output so we can merge/update
    if os.path.exists(out_path):
        with open(out_path) as f:
            try:
                output = json.load(f)
            except json.JSONDecodeError:
                output = {}
    else:
        output = {}

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        futures = {
            executor.submit(process_pair, load, carrier, broker, i + 1, total): (load, carrier)
            for i, (load, carrier) in enumerate(pairs)
        }

        for future in as_completed(futures):
            pair_id, result = future.result()
            output[pair_id] = result
            # Write incrementally so the server can serve partial results
            with open(out_path, "w") as f:
                json.dump(output, f, indent=2)

    print(f"\nDone. {total} pairs written to {out_path}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Freight Broker Copilot — AI Pipeline")
    parser.add_argument("--loads", default="../data/loads.json")
    parser.add_argument("--carriers", default="../data/carriers.json")
    parser.add_argument("--broker", default="../data/broker.json")
    parser.add_argument("--out", default="output.json")
    args = parser.parse_args()

    run_pipeline(args.loads, args.carriers, args.broker, args.out)
