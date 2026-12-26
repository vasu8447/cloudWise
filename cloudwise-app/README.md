# CloudWise — Cloud Service Model and Cost Advisor

## 1. Project Overview

- **Project name:** CloudWise – Cloud Service Model and Cost Advisor
- **Student name:** [Your Full Name]
- **University roll number:** [Your Roll Number]
- **Section:** CSE AIML
- **Problem chosen:** Problem 2 — CloudWise (Fundamental Cloud Computing, `25VA302`)
- **Summary (≤ 15 words):** Advises startups on cloud models, simulates 24-hour elasticity, and compares monthly ABES Cloud costs.

---

## 2. System Parameters

All system parameters and ABES Cloud rate card values live in **one single config file**:
[`src/config/cloudwise.config.ts`](src/config/cloudwise.config.ts)

| Parameter | Value | Constant Name |
| --- | --- | --- |
| Target utilisation | `70%` per instance | `SYSTEM_PARAMETERS.TARGET_UTILISATION` (`0.7`) |
| Minimum instances | `1`, at every hour | `SYSTEM_PARAMETERS.MIN_INSTANCES` (`1`) |
| Scale-up delay | `1 hour` (serves traffic from next hour) | `SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS` (`1`) |
| Billing month | `30 days` (`720 hours`) | `SYSTEM_PARAMETERS.DAYS_PER_MONTH` / `HOURS_PER_MONTH` |
| Reserved IaaS discount | `40% off`, billed for all `720 hours` | `SYSTEM_PARAMETERS.RESERVED_DISCOUNT` (`0.4`) |
| On-premise amortisation | `36 months` + `₹3,000/month` upkeep | `ABES_RATE_CARD.onPremise` |

**Core elasticity formula:**

```text
instances needed in an hour = max(1, ceil(requests per second ÷ (instance capacity × 0.70)))
```

### ABES Cloud Fictional Rate Card

| Option | Price | Capacity |
| --- | --- | --- |
| IaaS VM Small (2 vCPU, 4 GB) | ₹4 / hour | 100 req/s |
| IaaS VM Medium (4 vCPU, 8 GB) | ₹8 / hour | 200 req/s |
| IaaS VM Large (8 vCPU, 16 GB) | ₹16 / hour | 400 req/s |
| Reserved IaaS (any size) | 40% off, billed 720 hrs/month | Same as on-demand |
| PaaS app instance | ₹6 / hour (1 instance at a time) | 150 req/s |
| SaaS subscription | ₹150 / user / month | Unlimited |
| On-premise server (= VM Large) | ₹2,40,000 / 36 + ₹3,000 / month | 400 req/s |
| Storage | ₹2 / GB-month | — |
| Data transfer out | ₹5 / GB | — |

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](public/architecture-diagram.svg)

| Layer | Platform | Service Model | Why This Choice |
| --- | --- | --- | --- |
| **Frontend (UI)** | Next.js App Router on Vercel Hobby | **PaaS** | Managed global CDN, automatic HTTPS, zero server patching, instant Git deploys. |
| **Backend (API)** | Next.js API Routes (Serverless Functions) on Vercel | **PaaS / Serverless** | Stateless scale-to-zero execution; handles spikes automatically with zero idle cost. |
| **Database** | Neon PostgreSQL (Free Tier) | **PaaS (DBaaS)** | Managed serverless Postgres over TLS with JSONB storage for saved scenarios and shareable `/scenario/[id]` URLs. |
| **Object Storage** | Not required | — | Scenarios and reports are structured JSONB + printable client-side PDF (`window.print()`). |
| **Source Control & CI/CD** | GitHub (Public Repository) | **SaaS** | Version control, commit history tracking, and automated Vercel builds on push. |

The application is **100% stateless**: no scenario data is stored in server memory or local disk.

---

## 4. Proof of Zero Cost

- **Vercel Hobby Plan:** Free tier — no credit card entered, pauses rather than bills if limits are hit.
- **Neon PostgreSQL Free Plan:** 1 GB storage, 100 compute-hours, scales to zero after 5 min idle — no credit card entered.
- **GitHub Free:** Public repository — free forever.
- **Zero paid APIs / zero external AI APIs:** All recommendations and calculations are original, deterministic TypeScript logic.

> Confirmation: No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 Users

If all **800 students** open CloudWise at the same time during evaluation:

1. **What stays healthy first:** Static HTML, CSS, JavaScript, and SVG assets are served from Vercel's edge CDN, absorbing concurrent browser loads effortlessly.
2. **What faces pressure / fails first:** The **Neon PostgreSQL free-tier cold start and connection pool** is the first bottleneck when hundreds of requests simultaneously hit `/api/scenarios` or `/scenario/[id]` (first query after idle wakes Postgres in ~1–3 seconds; excessive parallel queries can queue).
3. **How elasticity handles it:**
   - **Frontend & `/api/estimate`:** Vercel Serverless Functions scale horizontally on demand across isolated containers — since `/api/estimate` is pure CPU math with zero DB calls, it absorbs 800 concurrent requests comfortably.
   - **Database protection:** Using Neon's serverless HTTP driver (`@neondatabase/serverless`) avoids exhausting long-lived TCP sockets. Under sustained load beyond free tier, enabling Neon's built-in PgBouncer pooler or read-caching the `/scenarios` list prevents timeouts.

---

## 6. Setup and API

### Environment Variables (`.env.example`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | For saving/loading scenarios | Neon PostgreSQL connection string (`postgresql://...?sslmode=require`) |
| `ROLL_NO` | Yes | Returned by `GET /api/health` and `GET /health` |
| `GIT_COMMIT_SHA` | Optional | Fallback commit hash (Vercel automatically sets `VERCEL_GIT_COMMIT_SHA`) |

### Local Setup Commands

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local and add your Neon DATABASE_URL and ROLL_NO

# 3. Run unit tests (verifies exact ABES rate card math & edge cases)
npm test

# 4. Run development server
npm run dev

# 5. Production build check
npm run typecheck
npm run build
```

Open `http://localhost:3000`.

### REST API Documentation

#### `GET /api/health` (and mirror `GET /health`)
Returns hackathon deployment verification JSON:

```json
{
  "roll_no": "2300320100000",
  "problem": 2,
  "commit": "a1b2c3d"
}
```

#### `POST /api/estimate`
Accepts a workload JSON payload, validates all fields, and returns the complete breakdown.

**Request body:**
```json
{
  "users": 800,
  "trafficCurve": [15, 10, 8, 8, 12, 25, 60, 120, 260, 340, 320, 280, 210, 250, 310, 290, 200, 130, 90, 75, 60, 45, 30, 20],
  "storageGb": 500,
  "dataOutGb": 250,
  "osControlRequired": false,
  "dataOnCampus": true,
  "template": "college-erp"
}
```

**Success (`200 OK`) returns:**
- `parameters`: active hackathon constants
- `sharedCosts`: `{ storageInr, transferInr }`
- `vmComparisons`: Small, Medium, Large VM monthly costs & elasticity summaries
- `costs`: array of `{ id, label, computeInr, storageInr, transferInr, totalInr, isCheapest }`
- `iaasElasticity` / `paasElasticity`: 24-hour instance table, waste %, savings, and every SLA breach hour
- `mixedPlan`: cheapest Reserved + On-demand combination (bonus)
- `breakEven`: 48-month On-premise vs Cloud crossover series (bonus)
- `recommendation`: `{ serviceModel, deploymentModel, recommendedVmSize, reasons, triggeredServiceRuleId, triggeredDeploymentRuleId }`

**Validation error (`400 Bad Request`):**
```json
{
  "error": "Workload validation failed.",
  "details": ["trafficCurve must contain exactly 24 hourly values (received 3)."]
}
```

#### `GET /api/scenarios`
Lists saved scenarios from Neon PostgreSQL (`200 OK`), or returns `503` if `DATABASE_URL` is not configured.

#### `POST /api/scenarios`
Body: `{ "name": "My Scenario", "workload": { ... } }`. Recomputes costs server-side, saves in Neon PostgreSQL, returns `201 Created` with `{ scenario, shareUrl }`.

#### `GET /api/scenarios/[id]` & `DELETE /api/scenarios/[id]`
Retrieves or deletes a single scenario by UUID (`400` invalid UUID, `404` not found, `503` DB unconfigured).

---

## 7. Important Links

- **Live Deployed App:** `[Add your Vercel URL after deploying]`
- **Health Endpoint:** `[Add your Vercel URL]/health` (and `/api/health`)
- **Public GitHub Repository:** `[Add your GitHub URL]`
- **Demo Video (2–3 min):** `[Add unlisted YouTube or Drive link]`

---

## 8. Declaration

I declare that this project is my own individual work completed within the 48-hour hackathon window, and I can explain every file and calculation during the viva.

- **AI tools used:** [Declare honestly which AI tools you used and what for, e.g., architecture assistance / code explanation / debugging.]
