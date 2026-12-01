# ConstructAI — Submission & System Documentation Report

**Project:** AI-Powered Multimodal Construction Intelligence Platform  
**Version:** `1.0.0`  
**Stack:** Python 3.9+ · FastAPI · Pydantic v2 · Groq (`meta-llama/llama-4-scout-17b-16e-instruct`) · Pollinations Flux · React 18 · Vite · Axios  
**Design System:** ClickHouse `DESIGN.md` (`#0a0a0a` canvas, `#1a1a1a` surface cards, `#faff69` primary accent, `Inter` + `JetBrains Mono`)

---

## 1. Executive Summary

ConstructAI unifies eight construction-domain AI workflows into a single full-stack web platform designed for site engineers, contractors, planners, and real estate analysts. Every AI interaction flows through a centralized FastAPI reasoning layer (`backend/ai_service.py`) protected by strict Pydantic v2 JSON contracts (`backend/schemas.py`) and deterministic domain fallbacks so the frontend never crashes on incomplete or offline responses.

---

## 2. Functional Requirements & Module Coverage

| # | Module | Endpoint | Inputs | Structured Outputs & Capabilities |
|---|---|---|---|---|
| 1 | **Site Safety Monitor** | `POST /api/safety-monitor` | Observation text, site photo (image), safety log (`.txt`, `.pdf`, `.csv`, `.md`, `.json`) | Risk level (`Low`–`Critical`), hazards, missing PPE, OSHA standards, corrective actions, parsed document insights |
| 2 | **Crack Detection** | `POST /api/crack-detection` | Crack description, close-up photo | Crack classification, severity (`Minor`–`Critical`), probable causes, structural risks, repair methods, preventive measures |
| 3 | **Project Planner** | `POST /api/project-planner` | Project brief, plot size, construction type, city, floors | Material BOQ (cement, sand, aggregate, steel, concrete, bricks), INR cost breakdown, phased schedule, Pollinations Flux render + SVG blueprint fallback |
| 4 | **Real Estate Valuation** | `POST /api/real-estate-valuation` | Location, area (sq ft), building age, property type, amenities (JSON or FormData) | Estimated value (`₹`), value range, price/sq.ft, monthly rental, annual yield %, 5-yr ROI outlook, drivers & risks |
| 5 | **Knowledge Base & Doc Gen** | `POST /api/knowledge-base` | Category (`safety`, `technique`, `doc_gen`), query | Summary, key controls, procedures, referenced IS/OSHA codes, downloadable `.md` SOP document |
| 6 | **Construction Chatbot** | `POST /api/chatbot` | Technical query + conversation history | Concise domain answer, standards references, clickable follow-up suggestions |
| 7 | **Daily Site Assistant** | `POST /api/site-assistant` | Planned activity, labour count, site condition, notes | Shift summary, daily task breakdown, materials/equipment, PPE checks, risk alerts |
| 8 | **Weather Advisor** | `POST /api/weather-advisor` | Planned activity, weather condition, temp (°C), wind (km/h) | `GO` / `PROCEED WITH CAUTION` / `NO-GO` decision, hazards, precautions, alternative execution windows |

---

## 3. System Architecture & Data Contracts

### Backend (`backend/`)
- **[main.py](backend/main.py):** FastAPI application, CORS middleware, `/api/health`, and 8 feature routes.
- **[schemas.py](backend/schemas.py):** Request and response Pydantic v2 models enforcing required keys, numeric types, and list defaults.
- **[ai_service.py](backend/ai_service.py):** Centralized Groq LLaMA 4 Scout multimodal handler (`_invoke_groq_json`), JSON cleanup/validation (`_validate_or_fallback`), Indian construction thumb-rule estimators, Pollinations Flux URL builder, and ClickHouse SVG schematic generator.
- **[file_parser.py](backend/file_parser.py):** Async base64 image encoder and multi-format document parser (`pypdf` for PDFs, UTF-8 decoding for text/CSV/Markdown/JSON).

### Frontend (`frontend/`)
- **[styles/clickhouse.css](frontend/src/styles/clickhouse.css):** Implements ClickHouse `DESIGN.md` color, typography, spacing, border-radius, and elevation tokens (`#0a0a0a`, `#121212`, `#1a1a1a`, `#242424`, `#2a2a2a`, `#faff69`, emerald/amber/rose/blue status badges, print stylesheet).
- **[App.jsx](frontend/src/App.jsx):** Pinned 64px top navigation bar, sticky module tab strip, mobile drawer, live backend status badge, and 4-column footer.
- **[components/ModuleLayout.jsx](frontend/src/components/ModuleLayout.jsx):** Shared `ModuleErrorBoundary`, `ModeBadge` (`LIVE LLAMA 4` vs `DEMO FALLBACK`), and `ExportToolbar` (JSON download, Markdown download, Print/PDF).
- **[pages/](frontend/src/pages/):** `OverviewPage.jsx` plus all 8 interactive module views.

---

## 4. Verification & Test Evidence

1. **Automated Backend Contract Tests (`pytest`):**
   - Command: `cd backend; .\.venv\Scripts\pytest.exe -v`
   - Result: **8 passed in 0.84s** covering `/api/health`, Safety Monitor (with text + uploaded `.txt` document and empty-payload `422` validation), Crack Detection, Project Planner (`INR` + SVG/Pollinations), Real Estate Valuation (both JSON and FormData), Knowledge Base Doc Gen, Chatbot, Daily Site Assistant, and Weather Advisor.
2. **Frontend Production Build (`Vite`):**
   - Command: `cd frontend; npm run build`
   - Result: Built cleanly in `3.10s` (`dist/index.html`, `dist/assets/index-DGexkO6f.css`, `dist/assets/index-B_-NFcMM.js`).
3. **End-to-End Browser Verification (Chrome):**
   - Tested live at `http://localhost:5173/` against `http://127.0.0.1:8000` in Demo Fallback mode.
   - Verified ClickHouse dark theme, all 8 module workflows returning HTTP `200`, live `image.pollinations.ai` Flux render (`200`) and SVG Blueprint fallback toggle, sticky navigation on scroll, Markdown document generation/export, and zero DevTools console errors or `404`s.

---

## 5. Setup & Reproducibility

1. **Backend:**
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\pip install -r requirements.txt
   copy .env.example .env
   # Optional: set GROQ_API_KEY in backend/.env for live LLaMA 4 Scout inference
   .\.venv\Scripts\uvicorn main:app --reload --port 8000
   ```
2. **Frontend:**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173/`.

---

## 6. Limitations & Future Enhancements

### Limitations
- Live multimodal vision/text reasoning requires a valid `GROQ_API_KEY` in `backend/.env`; without it, endpoints automatically execute in deterministic Demo Fallback mode.
- Architectural renders rely on external `image.pollinations.ai`; network blocks or rate limits trigger the built-in SVG blueprint schematic fallback.
- Analysis outputs are stateless per session (users export results via JSON, Markdown, or Print/PDF).
- Outputs are assistive engineering estimates and do not replace licensed structural or valuation sign-off.

### Future Enhancements
- Persistent database storage (SQLite / PostgreSQL) for project history and audit trails.
- Real-time weather API integration (OpenWeather / IMD) for coordinate-based forecasting.
- BIM / IFC drawing ingestion and automated CAD quantity extraction.
- Continuous CCTV / IoT site safety monitoring pipelines.
