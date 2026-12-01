# ConstructAI — Multimodal Construction Intelligence Platform

Full-stack AI platform for construction site safety inspection, structural crack diagnosis, Indian Rupee (₹) project planning, real estate valuation, technical knowledge & SOP generation, conversational assistance, daily shift planning, and weather-aware GO / NO-GO advisories.

Styled with the **ClickHouse `DESIGN.md`** design system (`#0a0a0a` canvas, `#1a1a1a` surface cards, `#faff69` electric yellow brand voltage, `Inter` + `JetBrains Mono`).

## Tech Stack

- **Backend:** Python 3.9+, FastAPI, Uvicorn, Pydantic v2, `python-multipart`, `pypdf`, Groq SDK (`meta-llama/llama-4-scout-17b-16e-instruct`)
- **Frontend:** React 18, Vite 5, React Router, Axios, Lucide Icons
- **Visualization:** Pollinations Flux image generation with inline ClickHouse SVG blueprint fallback

## Project Structure

```text
gen_ai_project/
├── backend/
│   ├── main.py            # FastAPI routes & CORS configuration
│   ├── schemas.py         # Strict Pydantic request/response contracts
│   ├── ai_service.py      # Centralized Groq LLaMA 4 + domain fallback layer
│   ├── file_parser.py     # Image base64 encoding & PDF/TXT/CSV document parser
│   ├── test_api.py        # Pytest contract & edge-case tests
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js     # Proxies /api -> http://localhost:8000
│   └── src/
│       ├── App.jsx
│       ├── api/client.js
│       ├── components/ModuleLayout.jsx
│       ├── pages/         # Overview + 8 functional modules
│       └── styles/clickhouse.css
└── README.md
```

## Quick Start

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
```

Optionally add your Groq API key in `backend/.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=meta-llama/llama-4-scout-17b-16e-instruct
```

> If `GROQ_API_KEY` is omitted, every endpoint automatically runs in **Demo Fallback** mode using deterministic construction engineering rules and strict Pydantic schemas.

Start the backend server:

```powershell
cd backend
.\.venv\Scripts\uvicorn main:app --reload --port 8000
```

Run backend tests:

```powershell
cd backend
.\.venv\Scripts\pytest -v
```

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests directly to `http://localhost:8000`.

## API Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | `GET` | Service status, active model, and module registry |
| `/api/safety-monitor` | `POST` | Multipart site photo, observation log, and TXT/PDF/CSV document analysis |
| `/api/crack-detection` | `POST` | Multipart crack close-up photo & structural diagnosis |
| `/api/project-planner` | `POST` | BOQ materials, INR cost breakdown, phased schedule, and Flux visual |
| `/api/real-estate-valuation` | `POST` | Indian market valuation in ₹, rental yield, and 5-yr ROI |
| `/api/knowledge-base` | `POST` | Safety/technique guidance and downloadable Markdown SOPs |
| `/api/chatbot` | `POST` | Conversational construction engineering assistant |
| `/api/site-assistant` | `POST` | Daily crew task list, equipment checks, and risk alerts |
| `/api/weather-advisor` | `POST` | Weather GO / PROCEED WITH CAUTION / NO-GO decisions |

## Limitations & Future Enhancements

### Current Limitations
- **API Key Dependency for Live Vision/LLM:** Live Meta LLaMA 4 Scout multimodal reasoning requires `GROQ_API_KEY` in `backend/.env`. Without a key, the system operates in deterministic **Demo Fallback** mode (`ai_mode: "demo"`), which uses engineering heuristics rather than pixel-level image inspection.
- **External Image Availability:** Architectural renders rely on `image.pollinations.ai` (Flux); when offline or rate-limited, the UI automatically falls back to an inline SVG architectural schematic.
- **Stateless Session Scope:** Reports, valuations, and chat sessions are not persisted to a database by default (exportable via JSON, Markdown, and Print/PDF).
- **Advisory Disclaimer:** AI diagnostics (crack detection, safety compliance, and Indian real estate valuations) are decision-support aids and do not replace certified structural engineers or licensed appraisers.

### Future Enhancements
- Persistent SQLite/PostgreSQL project history and multi-user authentication.
- Live weather API integration (OpenWeather / IMD) for automatic site coordinate forecasting.
- BIM / IFC file ingestion and automated CAD quantity takeoffs.
- Real-time IoT / CCTV site camera stream safety alerts.

