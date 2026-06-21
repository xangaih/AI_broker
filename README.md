# Freight Broker Copilot

AI-native tool that matches open freight loads to available carriers, scores every match, and surfaces the best ones with a pre-drafted carrier outreach message — so a broker can cover more loads without more phone calls.

## What it does

1. Reads open loads and available carriers from flat JSON files
2. Runs a 4-stage AI pipeline (Extract → Score → Draft → Enrich) on every compatible load–carrier pair
3. Scores matches 0–100 and assigns triage buckets (Cover Now / Needs Review / Low Priority)
4. Generates 3 carrier outreach message options per match
5. Presents everything in a triage dashboard — the broker reviews, calls the carrier, and clicks "Mark Booked"

## Stack

- **Backend:** Python 3.11, FastAPI, Anthropic SDK (claude-sonnet-4-5)
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS
- **Data:** Flat JSON files — no database

## Setup

### 1. Clone and configure

```bash
git clone <repo>
cd freight-broker-copilot
cp .env .env.local   # or edit .env directly
# Add your Anthropic API key to .env:
# ANTHROPIC_API_KEY=sk-ant-...
```

### 2. Install Python dependencies

```bash
pip install -r requirements.txt
```

### 3. Install frontend dependencies

```bash
cd ui && npm install
```

## Running locally

Open **two terminals**:

**Terminal 1 — API server:**
```bash
cd pipeline
uvicorn server:app --reload
# → http://localhost:8000
```

**Terminal 2 — Frontend:**
```bash
cd ui
npm run dev
# → http://localhost:5173
```

Then open http://localhost:5173 and click **Run Pipeline**.

## Running the pipeline manually

```bash
cd pipeline
python run.py \
  --loads ../data/loads.json \
  --carriers ../data/carriers.json \
  --broker ../data/broker.json \
  --out output.json
```

## Project structure

```
freight-broker-copilot/
├── data/
│   ├── loads.json          # Open loads from shippers
│   ├── carriers.json       # Available carriers
│   └── broker.json         # Broker config & margin targets
├── pipeline/
│   ├── run.py              # Pipeline entry point (ThreadPoolExecutor)
│   ├── extractor.py        # Stage 1: Extract facts (Claude)
│   ├── scorer.py           # Stage 2: Score match 0-100 (Claude)
│   ├── drafter.py          # Stage 3: Draft outreach messages (Claude)
│   ├── enricher.py         # Stage 4: Assign triage, compute margin (Python)
│   ├── prompts.py          # All Claude prompt templates
│   ├── utils.py            # JSON parsing helpers
│   ├── server.py           # FastAPI server
│   └── output.json         # Pipeline output (auto-generated)
└── ui/
    └── src/
        ├── App.tsx          # Root — layout, state, API calls
        ├── TabBar.tsx       # Triage tabs with live counts
        ├── LoadList.tsx     # Left panel — scrollable match list
        ├── LoadCard.tsx     # Compact match row
        ├── LoadDetail.tsx   # Right panel — full match detail
        ├── ScoreBadge.tsx   # Colored score pill
        └── types.ts         # TypeScript interfaces
```

## Triage buckets

| Bucket | Condition |
|---|---|
| Cover Now | Score ≥ 75 and no risk flags |
| Needs Review | Score ≥ 50, or has risk flags |
| Low Priority | Score 25–49 |
| Booked | Manually marked by broker |

## Pricing model

```
Carrier cost = distance × (rate/mi + fuel surcharge/mi)
Broker margin = shipper rate − carrier cost
Margin % = margin ÷ shipper rate × 100
```

Matches are scored partly on whether margin meets the broker's minimum (default 8%) and target (default 12%).
