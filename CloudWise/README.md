# CloudWise — Cloud Service Model & Cost Advisor

## 1. Project Overview
- **Project Name:** CloudWise
- **Student Name:** `[YOUR FULL NAME]`
- **University Roll Number:** `[YOUR ROLL NUMBER]`
- **Problem Chosen:** Problem 2 — CloudWise (Cloud Hackathon 2026 · 25VA302)
- **Summary (≤ 15 words):** Rule-based cloud service advisor, INR cost comparator, and 24-hour elasticity simulator for startups.

---

## 2. System Parameters
All mandatory system parameters and the entire fictional **ABES Cloud** rate card live in **one single config file**:
- **Config File:** [`backend/app/data/abes_cloud_pricing.json`](backend/app/data/abes_cloud_pricing.json)
- **Loader Module:** [`backend/app/system_params.py`](backend/app/system_params.py)

| Parameter | Value | Config Key |
|---|---|---|
| Target utilisation | **70%** (`0.70`) per instance | `system_parameters.target_utilisation` |
| Minimum instances | **1**, at every hour | `system_parameters.min_instances` |
| Scale-up delay | **1 hour** (new instance serves traffic from next hour) | `system_parameters.scale_up_delay_hours` |
| Billing month | **30 days** (`720` hours) | `system_parameters.month_days` / `hours_per_month` |
| Reserved IaaS discount | **40% off** × `720` hours | `rate_card.reserved_iaas_discount` |
| On-premise amortisation | **36 months** (`₹2,40,000` + `₹3,000/mo` upkeep) | `rate_card.on_premise` |

Formula implemented in [`backend/app/services/estimate_service.py`](backend/app/services/estimate_service.py):

```text
instances_needed = max(min_instances, ceil(requests_per_second / (instance_capacity * target_utilisation)))
```

---

## 3. Technical Architecture

```mermaid
flowchart LR
    U["User / Evaluator Browser"] --> FE["React + Vite Frontend\n(Vercel Hobby · Static CDN)"]
    FE -->|"HTTPS REST JSON\nPOST /api/estimate\nGET /health"| BE["Python FastAPI Backend\n(Render Free Web Service)"]
    BE --> CFG["Single Config File\nabes_cloud_pricing.json\n(System Params + ABES Rate Card)"]
    BE -->|"DATABASE_URL\n(Stateless Persistence)"| DB["Neon / Supabase Postgres\n(Free Tier · Saved Scenarios)"]
    BE -.->|"Optional HF_API_TOKEN\n(Card-Free Fallback NLP)"| AI["Hugging Face Inference API\n(or Local Zero-Cost Rule Parser)"]
```

| Layer | Technology & Host | Service Model | Why Chosen |
|---|---|---|---|
| **Frontend (UI)** | React 18 + Vite 6 + Recharts on **Vercel Hobby** (or Netlify Free) | **PaaS** (Managed Static Hosting & Edge CDN) | Automatic Git deployments, HTTPS, SPA `/scenario/{id}` rewrites, zero server maintenance. |
| **Backend (API)** | Python FastAPI + Pydantic v2 on **Render Free** | **PaaS** | Managed Python runtime, automatic OpenAPI `/docs`, native `/health` checks, stateless container restarts. |
| **Database** | **Neon Postgres Free** (or Supabase Free) via `DATABASE_URL` | **PaaS / DBaaS** | Persistent stateless storage for shareable `/scenario/{id}` records that survive redeploys. Local dev falls back to SQLite when `DATABASE_URL` is blank. |
| **Object Storage** | Not required | — | All reports export client-side to PDF via print stylesheet; no user file uploads needed. |
| **Optional AI Helper** | Hugging Face Inference API (free) / local rule-NLP fallback | **SaaS** (API) | Converts plain-English workload descriptions into form fields with zero card or paid API key. |

Deployment model for CloudWise itself: **Public Cloud** (no sensitive campus data is processed; simulated costs only).

---

## 4. Proof of Zero Cost
Every platform in the CloudWise stack uses an approved zero-cost free tier:
- **GitHub:** Public repository (Free)
- **Frontend:** Vercel Hobby Free (100 GB bandwidth/mo; pauses at limit, never billed) or Netlify Free
- **Backend:** Render Free Web Service (750 instance hrs/mo; sleeps after 15 min idle)
- **Database:** Neon Postgres Free (1 GB storage, no expiry) or Supabase Free (500 MB Postgres)
- **Optional AI:** Local zero-cost NLP parser (or free Hugging Face token if supplied)

> **Zero-Cost Confirmation:** No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan or trial was started.

---

## 5. Scaling to 800 Users
If all **800 students** open CloudWise simultaneously:
1. **Frontend (Vercel Edge CDN):** Static HTML/JS/CSS bundles are cached at edge POPs and absorb 800 concurrent visitors effortlessly with negligible latency.
2. **What fails first:** The **Render Free backend** (single small sleeping instance, 0.1–0.5 vCPU, 512 MB RAM) experiences CPU queueing and cold-start latency (~30–60s wake if sleeping), and synchronous DB connections can saturate a tiny Postgres pool (`DATABASE_URL`).
3. **How elasticity fixes it:**
   - Move `POST /api/estimate` (pure stateless math) to **serverless / auto-scaled FastAPI instances** behind a load balancer (horizontal scale-out).
   - Enable **connection pooling** (Neon pooled endpoint / PgBouncer) so 800 requests reuse a compact pool of Postgres connections.
   - Cache read-heavy endpoints (`GET /api/rules`, `GET /api/templates`, `GET /api/pricing`) at the CDN edge (`Cache-Control`).
   - Add a **keep-alive ping** during the 7-day evaluation window so Render Free stays warm.

---

## 6. Setup and API

### Local Setup

**1. Backend (FastAPI)**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit ROLL_NO in backend/.env if desired
uvicorn app.main:app --reload --port 8000
```
Open interactive Swagger docs at `http://localhost:8000/docs`.

**2. Frontend (React + Vite)**
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open `http://localhost:5173`. (Vite proxies `/api` and `/health` to `http://localhost:8000` automatically.)

### Free Deployment Instructions (Zero Card)
1. **Database (Neon Free):** Create a project on [neon.tech](https://neon.tech) with your college email (no card). Copy the `postgresql://...` connection string.
2. **Backend (Render Free):** Create a *Web Service* connected to your GitHub repo (`Root Directory: backend`, `Build: pip install -r requirements.txt`, `Start: uvicorn app.main:app --host 0.0.0.0 --port $PORT`). Add env vars: `ROLL_NO`, `PROBLEM_NUMBER=2`, `DATABASE_URL`, `CORS_ORIGINS=https://<your-frontend>.vercel.app`.
3. **Frontend (Vercel Hobby):** Import the same repo (`Root Directory: frontend`, `Framework: Vite`). Add env var `VITE_API_BASE_URL=https://<your-backend>.onrender.com`. (`frontend/vercel.json` already handles `/scenario/:id` SPA rewrites.)

### Environment Variable Names (from `.env.example`)
- `ROLL_NO` — Student roll number returned by `GET /health`
- `PROBLEM_NUMBER` — `2` (CloudWise)
- `GIT_COMMIT` — Optional short commit SHA (auto-detected from `RENDER_GIT_COMMIT`, `VERCEL_GIT_COMMIT_SHA`, or `git`)
- `APP_NAME` — API display name
- `APP_ENV` — `development` or `production`
- `CORS_ORIGINS` — Comma-separated allowed frontend origins
- `DATABASE_URL` — Neon/Supabase Postgres URL (`sqlite` fallback used locally if blank)
- `HF_API_TOKEN` — Optional free Hugging Face token for natural-language workload fill
- `HF_MODEL_ID` — Optional Hugging Face model ID
- `VITE_API_BASE_URL` — Deployed FastAPI backend base URL for the React build

### REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Mandatory health check returning `{ roll_no, problem: 2, commit, status, database_backend }` |
| `POST` | `/api/estimate` | **Primary API.** Accepts workload JSON and returns recommendation, full 30-day INR cost breakdown (compute, storage, transfer separately), 24h elasticity simulation, mixed plan, and 48-month break-even data |
| `GET` | `/api/rules` | Returns system parameters and all 8 rules (`S1–S4`, `D1–D4`) powering **How we decide** |
| `GET` | `/api/templates` | Returns built-in 24-hour traffic templates (`College ERP`, `Food Delivery`, `B2B SaaS`, `Exam Results`, `Steady API`) |
| `GET` | `/api/deployment-models` | Returns comparison details for Public, Private, Hybrid, and Community deployment models |
| `GET` | `/api/pricing` | Returns active single-file config (system parameters + ABES Cloud rate card) |
| `PUT` | `/api/pricing` | Updates system parameters or rate card live |
| `POST` | `/api/pricing/reset` | Restores official PDF default parameters and rate card |
| `GET` | `/api/scenarios` | Lists all saved scenarios |
| `POST` | `/api/scenarios` | Saves a workload + estimate and returns a shareable ID (`/scenario/{id}`) |
| `GET` | `/api/scenarios/{id}` | Fetches a saved scenario by ID |
| `GET` | `/api/scenarios/compare?left_id=&right_id=` | Compares two saved scenarios side by side with deltas |
| `DELETE` | `/api/scenarios/{id}` | Deletes a saved scenario |
| `POST` | `/api/ai/parse-workload` | **Optional AI Bonus.** Parses plain-English text into structured workload JSON (Hugging Face free API or local rule-NLP) |

#### Example `POST /api/estimate` Request
```json
{
  "name": "ABES College ERP",
  "users": 800,
  "traffic_curve": [15,10,8,8,12,25,65,140,290,420,480,450,280,360,440,410,260,150,110,130,120,85,50,25],
  "storage_gb": 250,
  "data_out_gb": 400,
  "os_control_needed": false,
  "data_on_campus": true,
  "shared_consortium": false
}
```

### Bonus Features Implemented
1. **48-Month Break-Even Chart:** Cumulative cost comparison pinpointing the exact month on-premise becomes cheaper than each cloud option.
2. **Optimal Mixed Plan:** Automatic sweep of reserved base instances (`0..peak`) + on-demand peak burst to find the lowest 30-day IaaS bill.
3. **Export Scenario Report as PDF:** Print-styled PDF export button (`Export PDF` in header).
4. **Optional Card-Free AI Quick Fill:** Plain-English workload description auto-fills the form via free Hugging Face Inference API or built-in zero-cost rule-NLP parser.

---

## 7. Important Links
- **Live Demo (Frontend):** `[ADD YOUR VERCEL/NETLIFY URL]`
- **Backend `/health`:** `[ADD YOUR RENDER URL/health]`
- **GitHub Repository:** `[ADD YOUR PUBLIC GITHUB REPO URL]`
- **Demo Video (2–3 min):** `[ADD UNLISTED YOUTUBE OR DRIVE LINK]`

---

## 8. Declaration
This project was built for **Cloud Hackathon 2026 (25VA302), Problem 2: CloudWise**.
- **AI Tools Declared:** `[Declare any AI assistant used, e.g., Antigravity / Gemini for scaffolding, UI styling, and debugging]`. I have reviewed and tested every file and can explain any module and perform live changes during the viva.
