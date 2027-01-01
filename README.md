<div align="center">

# 🚀 Rank Pilot — AI SEO Tracker & SERP Analyzer

### *Full-Stack Technical SEO Audit Engine, Google Keyword Rank Tracker & Gemini-Powered AI Consultant*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-ai--seo--tracker.vercel.app-00df9a?style=for-the-badge&logo=vercel&logoColor=white)](https://ai-seo-tracker.vercel.app)
[![API Status](https://img.shields.io/badge/Render%20Backend-Online-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://seo-tracker-backend-u651.onrender.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

<br/>

[![React 19](https://img.shields.io/badge/React%2019-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite%208-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind%20CSS%204-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js%2020-43853D?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express 5](https://img.shields.io/badge/Express%205-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB%20Atlas-4EA94B?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis%207-DC382D?style=flat-square&logo=redis&logoColor=white)](https://redis.io/)
[![BullMQ](https://img.shields.io/badge/BullMQ-Job%20Queue-FF6B6B?style=flat-square)](https://docs.bullmq.io/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini%20AI-8E75C2?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev/)
[![Docker](https://img.shields.io/badge/Docker%20Containerized-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)

<p align="center">
  <a href="#-key-features">Key Features</a> •
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-live-demo--preview">Live Demo</a> •
  <a href="#-quick-start-local-development">Quick Start</a> •
  <a href="#-docker-deployment--horizontal-scaling">Docker & Scaling</a> •
  <a href="#-api-reference">API Reference</a> •
  <a href="#-security-first-design">Security</a>
</p>

</div>

---

## 🌟 Overview

**Rank Pilot (AI SEO Tracker)** is a full-stack SEO intelligence platform built with the **MERN stack**, designed to give students, freelancers, and small website owners an accessible alternative to expensive commercial SEO suites like Semrush and Ahrefs.

It delivers **deterministic rule-based on-page SEO audits**, tracks live **Google SERP keyword positions**, uses **Google Gemini AI** for plain-language executive summaries and prioritized recommendations, supports **Continue with Google (OAuth 2.0)**, exports **data-driven PDF reports**, and scales background audits horizontally using **Redis + BullMQ**.

---

## ✨ Key Features

### 🩺 1. Technical SEO Audit Engine & PDF Export
- **Full HTML Inspection:** Analyses Title tags, Meta descriptions, Canonical links, Viewport settings, Charset, Open Graph (OG), and Twitter Cards.
- **Content & Structure Evaluation:** Heading hierarchy validator (`H1`–`H6`), word count assessment, and top keyword extractor with density percentages.
- **Link & Media Health:** Internal vs. external link counts and missing image `alt` attribute detection.
- **Deterministic Weighted Scoring (0–100):** Transparent scoring independent of AI:
  - 🟢 **SEO Quality** (`40%`) — Meta tags, headings, canonical, viewport, content length
  - ⚡ **Performance** (`20%`) — Server response latency, HTML payload weight, image count
  - ♿ **Accessibility** (`20%`) — Alt text coverage, language attribute, title, headings
  - 🛡️ **Best Practices** (`20%`) — HTTPS, charset, Open Graph, Twitter Card
- **Data-Driven PDF Export:** Download formatted SEO audit reports directly in the browser using **jsPDF** (including URL, audit date, scores, issues, and AI insights).

### 🤖 2. Gemini-Powered AI Insights
- **Executive AI SEO Summary:** Concise 2–3 sentence health diagnosis and primary improvement area.
- **Smart Recommendations:** 4 prioritized, actionable fixes referencing actual measured audit metrics.
- **Keyword Suggestions:** Relevant target keywords tailored to the audited page.
- **Automatic Multi-Model Fallback:** Cycles through candidate Gemini models (`gemini-3.1-flash-lite` → `gemini-3.1-flash-lite-preview` → `gemini-3.5-flash-lite` → `gemini-3.5-flash`) with 20s timeouts and strict JSON extraction.

### 🎯 3. Google SERP Rank Tracker
- **Dual Provider Architecture:** Uses **SerpApi** (up to 3 result pages by default) when `SERP_API_KEY` is configured, with a **Browserbase + Playwright** cloud-browser fallback (up to 5 pages / ~50 organic results).
- **Competitor & History Tracking:** Pinpoints target domain rank, records daily position history, tracks movement, and captures top 10 competing domains.
- **Pause/Resume & Refresh:** Toggle tracking on/off or trigger an on-demand rank refresh anytime.

### ⚙️ 4. Scalable Background Queue (Redis + BullMQ)
- **Async Non-Blocking Audits:** `POST /api/analysis` immediately returns a `processing` record ID so the browser never times out.
- **Persistent Queue & Retries:** Enqueues jobs on the `seo-analysis` BullMQ queue with **3 automatic retries**, exponential backoff (`3s`), and duplicate prevention (`jobId = analysisId`).
- **Horizontal Worker Scaling:** Standalone worker process (`npm run worker`) with configurable `WORKER_CONCURRENCY` (default `5`) and graceful `SIGINT`/`SIGTERM` shutdown.
- **Graceful Fallback:** Automatically runs audits in-process when `REDIS_URL` is not configured.

### 🔐 5. Authentication & Multi-Tenant Security
- **Email/Password + Google OAuth:** Supports classic bcrypt/JWT sign-in and one-click **Continue with Google** (`@react-oauth/google` + `google-auth-library` ID token verification).
- **Strict User Isolation:** Every audit and tracked keyword query is scoped to the authenticated `userId`.
- **Enterprise-Grade SSRF Protection:** Validates hostnames, resolves DNS, blocks private/loopback/link-local IP ranges via `ipaddr.js`, manually re-validates every redirect (max 5), and enforces 15s timeouts and 5 MB payload limits.
- **Configurable Daily Quota:** Defaults to 50 scans/day for Free accounts via `FREE_PLAN_DAILY_LIMIT`.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    User([👤 User / Browser])

    subgraph Frontend ["Frontend (Vercel / Nginx)"]
        ReactApp["React 19 + Vite SPA\nTailwind CSS 4 • TypeScript\nGoogle OAuth • jsPDF"]
    end

    subgraph Backend ["Backend API (Render / Docker)"]
        ExpressApp["Express 5 REST API\nNode.js 20 ESM"]
        SSRFGuard["SSRF Guard\n(DNS & IP Filter)"]
        HTMLAnalyzer["HTML Analyzer\nParser & Scorer"]
        GeminiService["Gemini AI Service\n(Fallback Chain)"]
        RankTracker["SERP Rank Tracker\nSerpApi / Browserbase"]
    end

    subgraph QueueLayer ["Horizontal Scaling Layer"]
        Redis[("Redis 7\nBullMQ Queue")]
        Workers["BullMQ Worker(s)\nworker-1 • worker-2 • worker-N"]
    end

    subgraph CloudServices ["External Services & DB"]
        MongoAtlas[("MongoDB Atlas")]
        GoogleAuth["Google OAuth 2.0"]
        GoogleAI["Google Gemini API"]
        SerpProviders["SerpApi / Browserbase Cloud"]
    end

    User -->|HTTPS| ReactApp
    ReactApp -->|ID Token| GoogleAuth
    ReactApp -->|REST API + JWT| ExpressApp
    ExpressApp -->|Enqueue Job (if REDIS_URL)| Redis
    Redis --> Workers
    Workers --> SSRFGuard
    SSRFGuard -->|Safe HTTP Fetch| TargetSite([🌐 Target Website])
    TargetSite -->|HTML| HTMLAnalyzer
    HTMLAnalyzer --> GeminiService
    GeminiService -->|REST| GoogleAI
    Workers --> MongoAtlas
    ExpressApp --> RankTracker
    RankTracker --> SerpProviders
    ExpressApp --> MongoAtlas
```

---

## 💻 Tech Stack

| Domain | Technologies Used |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Axios, jsPDF, `@react-oauth/google`, Lucide Icons, React Hot Toast |
| **Backend** | Node.js 20 (ESM), Express 5, Mongoose 9, `jsonwebtoken`, `bcrypt`, `google-auth-library` |
| **Queue & Scaling** | Redis 7, BullMQ, `ioredis` |
| **Artificial Intelligence** | Google Gemini API (`gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, `gemini-3.5-flash`) |
| **SERP & Automation** | SerpApi, Playwright Core, Browserbase Cloud SDK (`@browserbasehq/sdk`) |
| **DevOps & Hosting** | Docker (Multi-Stage Alpine), Nginx 1.27, Docker Compose, Render, Vercel |
| **Testing** | Node.js Native Test Runner (`node --test`) — **30/30 passing unit tests** |

---

## 🚀 Live Demo & Preview

* 🌐 **Production Frontend:** [https://ai-seo-tracker.vercel.app](https://ai-seo-tracker.vercel.app)
* ⚙️ **Production API:** [https://seo-tracker-backend-u651.onrender.com](https://seo-tracker-backend-u651.onrender.com)

> **Note:** The Render free tier backend may sleep after inactivity; the first request can take ~30–50 seconds to wake up.

---

## 📦 Project Directory Structure

```text
AI-SEO-Tracker/
├── client/                         # React 19 + TypeScript Frontend
│   ├── src/
│   │   ├── components/             # ScoreGauge, IssueCard, AnalysesCard, Navbar, ProtectedRoute
│   │   ├── context/                # AppContext (Auth + Google OAuth + API), ThemeContext
│   │   ├── pages/                  # Home, Login, Dashboard, Analyze, Report, RankTracker, RankDetail, History
│   │   ├── utils/                  # generateSeoReportPdf.ts (jsPDF export)
│   │   └── App.tsx                 # Routes & Protected Wrappers
│   ├── Dockerfile                  # Multi-stage production build (Node -> Nginx)
│   ├── nginx.conf                  # SPA routing + gzip + asset caching
│   └── vercel.json                 # Vercel deployment config
├── server/                         # Express 5 Backend
│   ├── config/                     # db.js (MongoDB Atlas), redis.js (ioredis connection)
│   ├── controllers/                # authController, analysisController, rankController
│   ├── middleware/                 # auth.js (JWT verification)
│   ├── models/                     # User, Analysis, KeywordTracking
│   ├── queues/                     # analysisQueue.js (BullMQ queue + enqueue helper)
│   ├── routes/                     # /api/auth, /api/analysis, /api/rank
│   ├── services/                   # ssrfGuard, htmlAnalyzer, analysisService, geminiService, rankTrackerService
│   ├── workers/                    # analysisWorker.js (scalable BullMQ consumer)
│   ├── tests/                      # 30 automated unit tests (incl. analysisQueue.test.js)
│   └── Dockerfile                  # Production Node.js Alpine image
├── docker-compose.yml              # Redis + Backend + Scalable Worker + Frontend (Nginx)
└── render.yaml                     # Render Blueprint configuration
```

---

## ⚡ Quick Start (Local Development)

### Prerequisites
* **Node.js** `20.19+` or `22.12+`
* **npm** `10+`
* **MongoDB** (local or MongoDB Atlas URI)
* **Redis** *(optional for local dev — required only when testing BullMQ workers)*

### 1. Clone the Repository
```bash
git clone https://github.com/Adity-code2145/AI-SEO-Tracker.git
cd AI-SEO-Tracker
```

### 2. Configure Environment Variables

Create `server/.env`:
```dotenv
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/seo-tracker
JWT_SECRET=your_super_secret_jwt_key
GEMINI_API_KEY=your_gemini_api_key
SERP_API_KEY=your_serpapi_key
BROWSERBASE_API_KEY=your_browserbase_api_key
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_SEARCH_COUNTRY=in
GOOGLE_SEARCH_LANGUAGE=en
CLIENT_URL=http://localhost:5173
FREE_PLAN_DAILY_LIMIT=50

# Optional: Enable Redis + BullMQ workers for horizontal scaling
REDIS_URL=redis://localhost:6379
WORKER_CONCURRENCY=5
```

Create `client/.env`:
```dotenv
VITE_BACKEND_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
```

### 3. Install Dependencies & Run

```bash
# Terminal 1: Backend API
cd server
npm install
npm run server       # http://localhost:5000

# Terminal 2: BullMQ Worker (only needed when REDIS_URL is configured)
cd server
npm run worker

# Terminal 3: Frontend
cd client
npm install
npm run dev          # http://localhost:5173
```

---

## 🐳 Docker Deployment & Horizontal Scaling

Spin up **Redis**, **Backend API**, **Worker**, and **Frontend (Nginx)** with one command:

```bash
# 1. Copy sample environment file
cp .env.example .env

# 2. Fill in your credentials in .env, then start all services:
docker compose up --build -d

# 3. Scale BullMQ workers horizontally (e.g., 3 concurrent worker containers):
docker compose up --build -d --scale worker=3
```

- **Frontend Application:** `http://localhost:3000`
- **Backend API:** `http://localhost:5000`
- **Redis Queue:** `localhost:6379`

To stop containers:
```bash
docker compose down
```

---

## 🧪 Testing & Code Quality

The automated test suite covers access control, HTML parsing/scoring, SSRF mitigation, rank tracking (SerpApi & Browserbase), rank utilities, and BullMQ queue behavior:

```bash
# Run server test suite (30 tests)
cd server
npm test

# Run client lint & production build
cd ../client
npm run lint
npm run build
```

```text
✔ getAnalysis rejects invalid ObjectId with 400
✔ getAnalysis queries strictly with the authenticated userId
✔ deleteAnalysis enforces user ownership and returns 404 if record belongs to someone else
✔ isRedisEnabled returns false when REDIS_URL is not set
✔ enqueueAnalysis returns false when no queue is configured
✔ enqueueAnalysis adds job with analysisId as jobId when queue is provided
✔ extractSeoData parses metadata, headings, links, and images accurately
✔ computeSeoScoreAndIssues awards high score for compliant page
✔ uses SerpApi when SERP_API_KEY is configured and stops once domain is found
✔ isIpSafe correctly detects public unicast vs private/loopback/link-local IPs
✔ safeFetchHtml re-validates redirect destinations against SSRF
...
ℹ tests 30 | pass 30 | fail 0 (100% passing)
```

---

## 📡 API Reference

All protected routes require an `Authorization: Bearer <token>` header.

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new user account | ❌ No |
| `POST` | `/api/auth/login` | Login user & return JWT token | ❌ No |
| `POST` | `/api/auth/google` | Verify Google ID token & return JWT token | ❌ No |
| `GET` | `/api/auth/user` | Fetch active user profile & daily quota | 🔒 Yes |

### 🔍 SEO Analysis (`/api/analysis`)
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/api/analysis` | Queue a website URL for technical audit | 🔒 Yes |
| `GET` | `/api/analysis` | List user audits (`?page=`, `?search=`, `?sort=`, `?status=`) | 🔒 Yes |
| `GET` | `/api/analysis/:id` | Get audit results & category scores | 🔒 Yes |
| `POST` | `/api/analysis/:id/ai-insights` | Generate/regenerate Gemini AI insights | 🔒 Yes |
| `DELETE` | `/api/analysis/:id` | Delete an audit record | 🔒 Yes |

### 📈 SERP Rank Tracking (`/api/rank`)
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/api/rank/add` | Add `{ keyword, url }` to track Google rank | 🔒 Yes |
| `GET` | `/api/rank/list` | List all tracked keywords & latest ranks | 🔒 Yes |
| `GET` | `/api/rank/:id` | Get rank history, competitors & trends | 🔒 Yes |
| `POST` | `/api/rank/:id/refresh` | Trigger real-time rank check | 🔒 Yes |
| `POST` | `/api/rank/:id/toggle` | Pause or resume tracking for a keyword | 🔒 Yes |
| `DELETE` | `/api/rank/:id` | Remove a tracked keyword | 🔒 Yes |

---

## 🔒 Security-First Design

1. **SSRF Mitigation:** Validates URLs and DNS resolution prior to HTTP fetches, blocks private/loopback/link-local/carrier-grade NAT ranges (`ipaddr.js`), and manually re-validates every redirect hop (max 5).
2. **Resource Exhaustion Protection:** Enforces `15s` request timeouts, `5 MB` max payload size, strict HTML content-type validation, and configurable daily scan quotas (`FREE_PLAN_DAILY_LIMIT`).
3. **Authentication & Account Safety:** Salted `bcrypt` hashing (excluded from responses), verified Google OAuth ID tokens (`email_verified === true`), and signed 30-day JWT tokens.
4. **Cross-Tenant Isolation:** Database queries enforce `{ _id: recordId, userId: req.userId }` on reads, updates, and deletes.
5. **Strict CORS & Env Hygiene:** Whitelists allowed origins only; all secrets remain in environment variables excluded from Git.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <b>Built with ❤️ by <a href="https://github.com/Adity-code2145">Aditya Raj</a></b>
  <br/>
  <i>If you find this project helpful, please give it a ⭐ on GitHub!</i>
</div>
