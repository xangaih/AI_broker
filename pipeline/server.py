"""
FastAPI server — serves output.json to the React UI and manages pipeline runs.

Endpoints:
  GET  /matches   — returns all scored matches from output.json
  GET  /status    — returns pipeline run state
  POST /run       — triggers run.py as a subprocess
  POST /book/:id  — marks a match as booked
  POST /untriage  — resets triage for a match
"""

import json
import os
import subprocess
import sys
import threading
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv(dotenv_path=Path(__file__).parent.parent / ".env")

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR.parent / "data"
OUTPUT_FILE = BASE_DIR / "output.json"
BOOKED_FILE = BASE_DIR / "booked.json"

app = FastAPI(title="Freight Broker Copilot API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:4173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pipeline_state = {
    "running": False,
    "progress": "",
    "done": 0,
    "total": 0,
    "error": None,
}
state_lock = threading.Lock()


def load_output() -> dict:
    if not OUTPUT_FILE.exists():
        return {}
    with open(OUTPUT_FILE) as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return {}


def load_booked() -> set:
    if not BOOKED_FILE.exists():
        return set()
    with open(BOOKED_FILE) as f:
        try:
            return set(json.load(f))
        except (json.JSONDecodeError, TypeError):
            return set()


def save_booked(booked: set):
    with open(BOOKED_FILE, "w") as f:
        json.dump(list(booked), f)


@app.get("/matches")
def get_matches():
    data = load_output()
    booked = load_booked()
    matches = []
    for pair_id, match in data.items():
        entry = {"pairId": pair_id, **match}
        if pair_id in booked:
            entry["triage"] = "booked"
        matches.append(entry)
    # Sort by matchScore desc
    matches.sort(key=lambda m: m.get("matchScore", 0), reverse=True)
    return matches


@app.get("/status")
def get_status():
    with state_lock:
        return dict(pipeline_state)


class TriageOverride(BaseModel):
    pairId: str
    triage: str


@app.post("/book/{pair_id}")
def book_match(pair_id: str):
    booked = load_booked()
    booked.add(pair_id)
    save_booked(booked)
    return {"ok": True, "pairId": pair_id, "triage": "booked"}


@app.post("/unbook/{pair_id}")
def unbook_match(pair_id: str):
    booked = load_booked()
    booked.discard(pair_id)
    save_booked(booked)
    data = load_output()
    triage = data.get(pair_id, {}).get("triage", "needs_review")
    return {"ok": True, "pairId": pair_id, "triage": triage}


def _run_pipeline_subprocess():
    with state_lock:
        pipeline_state["running"] = True
        pipeline_state["progress"] = "Starting pipeline..."
        pipeline_state["done"] = 0
        pipeline_state["total"] = 0
        pipeline_state["error"] = None

    try:
        proc = subprocess.Popen(
            [
                sys.executable,
                str(BASE_DIR / "run.py"),
                "--loads", str(DATA_DIR / "loads.json"),
                "--carriers", str(DATA_DIR / "carriers.json"),
                "--broker", str(DATA_DIR / "broker.json"),
                "--out", str(OUTPUT_FILE),
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            cwd=str(BASE_DIR),
        )

        for line in proc.stdout:
            line = line.rstrip()
            if not line:
                continue
            print(line, flush=True)

            with state_lock:
                pipeline_state["progress"] = line

                # Parse "[N/M] Processing..." lines
                if line.startswith("[") and "/" in line:
                    try:
                        bracket_content = line[1: line.index("]")]
                        done_str, total_str = bracket_content.split("/")
                        pipeline_state["done"] = int(done_str)
                        pipeline_state["total"] = int(total_str)
                    except (ValueError, IndexError):
                        pass

        proc.wait()

        with state_lock:
            pipeline_state["running"] = False
            if proc.returncode != 0:
                pipeline_state["error"] = f"Pipeline exited with code {proc.returncode}"
                pipeline_state["progress"] = "Pipeline failed — check server logs."
            else:
                pipeline_state["progress"] = "Pipeline complete."

    except Exception as e:
        with state_lock:
            pipeline_state["running"] = False
            pipeline_state["error"] = str(e)
            pipeline_state["progress"] = f"Pipeline error: {e}"


@app.post("/run")
def run_pipeline():
    with state_lock:
        if pipeline_state["running"]:
            raise HTTPException(status_code=409, detail="Pipeline is already running.")

    thread = threading.Thread(target=_run_pipeline_subprocess, daemon=True)
    thread.start()
    return {"ok": True, "message": "Pipeline started."}


@app.get("/health")
def health():
    return {"ok": True}
