# AI-Powered Multimodal Construction Intelligence Platform

An end-to-end full-stack decision-support platform for construction professionals built with **React.js + Vite + Tailwind CSS** and a **FastAPI** Python backend supporting **Google Gemini** and **OpenAI Vision** multimodal LLMs (with a built-in deterministic demo fallback mode), **strict Pydantic JSON data contracts**, **live Open-Meteo weather telemetry**, and **in-memory + local JSON/file storage**.

## System Architecture

Aligned with [Architecture.jpg](file:///home/krish/gen-ai/Project-Submission/Architecture.jpg):

- **React Frontend (`frontend/`)**: Responsive dashboard capturing construction site photos, structural close-ups, project specifications, valuation inputs, and engineering queries.
- **FastAPI Backend (`backend/app/`)**: Validates requests with Pydantic v2, evaluates uploaded image quality/resolution via Pillow, routes multimodal prompts to Gemini or OpenAI (or deterministic demo fallback), and enforces strict JSON response schemas.
- **Data Storage (`backend/data/`)**: In-memory store synchronized atomically to `backend/data/records.json` with uploaded images persisted locally under `backend/data/uploads/`.
- **AI Intelligence Modules**:
  1. **Construction Site Safety Monitoring** (`/api/safety/analyze`) — PPE compliance checklist, hazard classification, risk score, and immediate corrective actions.
  2. **Structural Crack Detection & Analysis** (`/api/cracks/analyze`) — Crack type, orientation, severity, estimated width, probable causes, repair protocol, and recommended NDT tests.
  3. **Construction Project Planning & Architectural Visualization** (`/api/planning/generate`) — Material estimation (BOQ), multi-currency cost breakdown, phase-wise Gantt schedule, and interactive SVG floor plan schematic.
  4. **Real Estate Valuation** (`/api/valuation/estimate`) — Fair market valuation range, price/sq.ft, rental yield, weighted valuation drivers, and renovation ROI tips.
  5. **Daily Site Assistance & Weather-Aware Advisory** (`/api/assistant/daily-advisory`) — Live Open-Meteo weather (with manual override & offline fallback), activity workability matrix, toolbox talk, and supervisor checklist.
  6. **Construction Knowledge Assistant** (`/api/assistant/knowledge`) — Multimodal Q&A grounded in IS 456, IS 13920, NBC, ACI, ASTM, and OSHA standards.

## Quick Start

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
# Optional: add GEMINI_API_KEY and/or OPENAI_API_KEY in .env
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Or run both together from the project root:

```bash
chmod +x start.sh
./start.sh
```

Then open `http://localhost:5173` in your browser (API docs available at `http://127.0.0.1:8000/docs`).

## Environment Variables (`backend/.env`)

| Variable | Description | Default |
|---|---|---|
| `LLM_PROVIDER` | `gemini`, `openai`, or `demo` | `gemini` |
| `GEMINI_API_KEY` | Google Gemini API key (`google-genai`) | `""` |
| `GEMINI_MODEL` | Gemini model ID | `gemini-2.5-flash` |
| `OPENAI_API_KEY` | OpenAI API key (`openai`) | `""` |
| `OPENAI_MODEL` | OpenAI multimodal model ID | `gpt-4o-mini` |
| `ALLOW_DEMO_FALLBACK` | Fall back to deterministic analyzer if API key missing or call fails | `true` |
| `DEFAULT_CURRENCY` | Default currency (`INR`, `USD`, `EUR`, `GBP`, `AED`) | `INR` |
| `DATA_DIR` | Directory for `records.json` and `uploads/` | `./data` |

## Testing

Run the end-to-end backend test suite (covers functional endpoints, schema validation, persistence reload, and edge cases like corrupted/tiny/missing images and invalid dimensions):

```bash
cd backend
PYTHONPATH=. pytest -v tests/test_api_e2e.py
```

Build and verify the frontend bundle:

```bash
cd frontend
npm run build
```

## Known Limitations

- **Live Vision vs. Demo Fallback**: Without a configured `GEMINI_API_KEY` or `OPENAI_API_KEY`, the platform transparently executes its deterministic engineering/diagnostic fallback (`analysis_mode: "demo_fallback"`) using metadata and Pillow image telemetry rather than true semantic pixel understanding.
- **Architectural Visualization**: Generates a parametric 2D SVG room schematic rather than photorealistic 3D CAD/BIM renders.
- **Engineering Disclaimer**: AI safety audits, crack diagnostics, and cost/valuation outputs are decision-support estimates and do not replace certified structural engineering inspections or statutory appraisals.
