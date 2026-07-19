# BrainBytes AI Tutoring Platform

[![BrainBytes CI/CD](https://github.com/HJVille/brainbytes-ai/actions/workflows/main.yml/badge.svg?branch=week-11-terminal-assessment-draft)](https://github.com/HJVille/brainbytes-ai/actions/workflows/main.yml?query=branch%3Aweek-11-terminal-assessment-draft)

## CI/CD Status

Badge below tracks the `week-11-terminal-assessment-draft` branch specifically (the current, submitted state of this project) — not whatever GitHub's default branch happens to be.

| Workflow | Status |
|---|---|
| CI/CD (lint, test, security, build, deploy) | [![BrainBytes CI/CD](https://github.com/HJVille/brainbytes-ai/actions/workflows/main.yml/badge.svg?branch=week-11-terminal-assessment-draft)](https://github.com/HJVille/brainbytes-ai/actions/workflows/main.yml?query=branch%3Aweek-11-terminal-assessment-draft) |

An AI-powered tutoring platform for Filipino students (ages 12–22), built with a multi-container Docker setup using Next.js, Node.js, and MongoDB.

## Team Members

| Name | GitHub | Role | Email |
|---|---|---|---|
| Harty Joy G. Villegas | HJVille | Full-Stack / DevOps | lr.hjvillegas@mmdc.mcl.edu.ph |
| Broose Henrik Membreve | Brshnrk18 | CI/CD / Deployment | lr.bhmembreve@mmdc.mcl.edu.ph |

---

## How to Run the Application

### Prerequisites

- [Docker](https://www.docker.com/) and Docker Compose installed
- A free [Hugging Face](https://huggingface.co/) account with an API token
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) account with a cluster created

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd brainbytes-ai
```

### 2. Set up environment variables

Copy the example file and fill in your token:

```bash
cp .env.example .env
```

Open `.env` and replace the placeholders:

```
HUGGINGFACE_TOKEN=your_actual_token_here
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/brainbytes?retryWrites=true&w=majority&appName=brainbytes
```

### 3. Start the application

```bash
docker-compose up --build
```

This starts two containers:
- **frontend** — Next.js app at `http://localhost:8080`
- **backend** — Node.js API at `http://localhost:3000`

The database is hosted on MongoDB Atlas (cloud) — no local database container is needed.

### 4. Verify container communication

Open a second terminal while the containers are running:

```bash
docker-compose ps
curl http://localhost:3000/api/health
curl "http://localhost:3000/api/profiles"
```

For the Week 3 chat persistence test, run:

```bash
docker-compose exec backend node tests/chat.test.js
```

This test checks the backend health endpoint, creates a temporary student profile, sends a chat message, confirms the message history was saved in MongoDB Atlas, verifies empty-message validation, and removes the temporary profile.

### 5. Stop the application

```bash
docker-compose down
```

Data is stored in MongoDB Atlas and is not affected by stopping the containers.

---

## API Documentation

Base URL: `http://localhost:3000`

### Health Check

#### `GET /api/health`

Returns the backend container status and database connection state.

**Example response:**
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-05-25T00:00:00.000Z"
}
```

---

### Messages

#### `GET /api/messages`

Returns stored messages for a student profile. Optionally filter by subject and paginate the history.

**Query parameters:**

| Parameter | Type | Description |
|---|---|---|
| `subject` | string | Filter by subject (`math`, `science`, `english`, `filipino`) |
| `profileId` | string | Required. Filter messages by student profile ID |
| `limit` | number | Optional. Number of messages to return, maximum `100` |
| `skip` | number | Optional. Number of recent messages to skip before returning results |

**Example request:**
```
GET /api/messages?subject=math&profileId=664abc...&limit=20&skip=0
```

**Example response:**
```json
[
  {
    "_id": "664abc...",
    "text": "What is a quadratic equation?",
    "isUser": true,
    "subject": "math",
    "questionType": "definition",
    "sentiment": "neutral",
    "createdAt": "2025-05-15T10:00:00.000Z"
  },
  {
    "_id": "664abd...",
    "text": "A quadratic equation is an equation where the highest power of the variable is 2...",
    "isUser": false,
    "subject": "math",
    "questionType": "definition",
    "sentiment": "neutral",
    "createdAt": "2025-05-15T10:00:01.000Z"
  }
]
```

---

#### `POST /api/messages`

Sends a user message and returns both the saved user message and the tutor response.

**Request body:**
```json
{
  "text": "What is photosynthesis?",
  "subject": "science",
  "profileId": "664abc..."
}
```

`profileId` is required so each student only sees their own conversation history.

**Response:**
```json
{
  "userMessage": {
    "_id": "664abc...",
    "text": "What is photosynthesis?",
    "isUser": true,
    "subject": "science",
    "questionType": "definition",
    "sentiment": "neutral",
    "createdAt": "2025-05-15T10:00:00.000Z"
  },
  "aiMessage": {
    "_id": "664abd...",
    "text": "Photosynthesis is the process plants use to make food...",
    "isUser": false,
    "subject": "science",
    "questionType": "definition",
    "sentiment": "neutral",
    "createdAt": "2025-05-15T10:00:01.000Z"
  },
  "category": "science",
  "questionType": "definition",
  "sentiment": "neutral"
}
```

---

### User Profiles

#### `POST /api/profiles`

Creates a new student profile.

**Request body:**
```json
{
  "name": "Maria Santos",
  "email": "maria@example.com",
  "preferredSubjects": ["math", "science"]
}
```

**Response:** `201 Created` — the saved profile object.

---

#### `GET /api/profiles`

Returns all student profiles, sorted by newest first.

**Response:**
```json
[
  {
    "_id": "664abc...",
    "name": "Maria Santos",
    "email": "maria@example.com",
    "preferredSubjects": ["math", "science"],
    "createdAt": "2025-05-15T10:00:00.000Z"
  }
]
```

---

#### `GET /api/profiles/:id`

Returns a single profile by ID.

---

#### `PUT /api/profiles/:id`

Updates a profile by ID.

**Request body:** Same fields as POST — `name`, `email`, `preferredSubjects`.

---

#### `DELETE /api/profiles/:id`

Deletes a profile by ID.

---

### Learning Materials

#### `POST /api/materials`

Adds a new learning material.

**Request body:**
```json
{
  "subject": "science",
  "topic": "The Water Cycle",
  "content": "The water cycle describes how water moves through evaporation, condensation, and precipitation.",
  "profileId": "664abc..."
}
```

**Response:** `201 Created` — the saved material object.

---

#### `GET /api/materials`

Returns all learning materials. Optionally filter by subject.

**Query parameters:**

| Parameter | Type | Description |
|---|---|---|
| `profileId` | string | Required. Filter notes by student profile ID |
| `subject` | string | Filter by subject |

**Example request:**
```
GET /api/materials?profileId=664abc...&subject=science
```

---

#### `PUT /api/materials/:id`

Updates an existing learning material for the active student profile.

**Request body:**
```json
{
  "subject": "science",
  "topic": "Updated Water Cycle",
  "content": "Water moves through evaporation, condensation, and precipitation.",
  "profileId": "664abc..."
}
```

---

#### `DELETE /api/materials/:id`

Deletes a learning material for the active student profile.

**Example request:**
```
DELETE /api/materials/664abc...?profileId=664abc...
```

**Response:** `200 OK` — `{ "message": "Learning material deleted" }`

---

### Flashcards

#### `POST /api/flashcards`

Creates a new flashcard.

**Request body:**
```json
{
  "question": "What is the powerhouse of the cell?",
  "answer": "The mitochondria.",
  "subject": "science",
  "profileId": "664abc..."
}
```

`profileId` is required so each student only sees their own flashcards. `subject` is optional.

**Response:** `201 Created` — the saved flashcard object.

---

#### `GET /api/flashcards`

Returns flashcards. Optionally filter by profile or subject.

**Query parameters:**

| Parameter | Type | Description |
|---|---|---|
| `profileId` | string | Required. Filter by student profile ID |
| `subject` | string | Filter by subject |

**Example request:**
```
GET /api/flashcards?profileId=664abc...&subject=science
```

---

#### `DELETE /api/flashcards/:id`

Deletes a flashcard by ID.

**Response:** `200 OK` — `{ "message": "Flashcard deleted" }`

---

## Database Schema Design

MongoDB is used for all data storage. Four collections are defined:

### `messages`

Stores every chat message (both user and AI).

| Field | Type | Description |
|---|---|---|
| `text` | String | The message content |
| `isUser` | Boolean | `true` for user messages, `false` for AI responses |
| `subject` | String | Subject the message belongs to (default: `general`) |
| `questionType` | String | Detected type: `definition`, `explanation`, `example`, `general` |
| `sentiment` | String | Detected sentiment: `neutral`, `confused`, `frustrated` |
| `profileId` | ObjectId | Reference to the student profile (required by API) |
| `createdAt` | Date | Auto-set timestamp |

**Indexes and validation:**
- `profileId` and `{ profileId, createdAt }` are indexed for faster chat history retrieval.
- Message text is required, trimmed, and limited to 1000 characters.

### `userprofiles`

Stores student profile information.

| Field | Type | Description |
|---|---|---|
| `name` | String | Student's full name (required) |
| `email` | String | Student's email address (required) |
| `preferredSubjects` | [String] | List of subjects the student studies |
| `createdAt` | Date | Auto-set timestamp |

**Validation:** Name and email are required, trimmed, and length-limited.

### `learningmaterials`

Stores reviewer notes and study materials.

| Field | Type | Description |
|---|---|---|
| `subject` | String | Subject category (required) |
| `topic` | String | Title or topic name (required) |
| `content` | String | The material content or notes (required) |
| `profileId` | ObjectId | Reference to the student profile (required by API) |
| `createdAt` | Date | Auto-set timestamp |

**Indexes and validation:**
- `{ profileId, subject, createdAt }` is indexed for profile and subject filtering.
- Subject, topic, and content are required and trimmed.

### `flashcards`

Stores flashcard question-and-answer pairs for self-testing.

| Field | Type | Description |
|---|---|---|
| `question` | String | The flashcard question (required) |
| `answer` | String | The flashcard answer (required) |
| `subject` | String | Subject category (default: `general`) |
| `profileId` | ObjectId | Reference to the student profile (required by API) |
| `createdAt` | Date | Auto-set timestamp |

**Indexes and validation:**
- `{ profileId, subject, createdAt }` is indexed for profile and subject filtering.
- Question and answer are required, trimmed, and length-limited.

---

## AI Enhancements

The AI service (`backend/aiService.js`) uses three layers of intelligence before optionally calling the Hugging Face API.

### 1. Subject Detection (`detectSubject`)

Automatically classifies questions into one of five subjects based on keywords, independent of what the user selected in the UI:

| Subject | Example keywords |
|---|---|
| Math | `calculate`, `algebra`, `fraction`, `trigonometry`, `derivative`, `integral`, `probability` |
| Science | `photosynthesis`, `evaporation`, `chemistry`, `physics`, `genetics`, `electricity`, `volcano` |
| English | `grammar`, `essay`, `thesis`, `literary device`, `research paper`, `citation` |
| Filipino | `tagalog`, `salita`, `kahulugan`, `tayutay`, `pangngalan`, `pandiwa` |
| General | fallback for anything unmatched |

### 2. Question Type Detection (`detectQuestionType`)

Identifies what kind of answer is needed and tailors the response accordingly:

| Type | Trigger keywords |
|---|---|
| `definition` | "what is", "ano ang", "define", "kahulugan" |
| `explanation` | "explain", "why", "how", "bakit", "paano", "paliwanag" |
| `example` | "example", "halimbawa", "sample" |
| `general` | everything else |

### 3. Sentiment Analysis (`detectSentiment`)

Detects when a student is struggling and prepends a supportive phrase ("Let's break it down simply.") to the response:

| Sentiment | Trigger keywords |
|---|---|
| `confused` | "don't get", "confused", "nalilito", "di ko gets" |
| `frustrated` | "frustrated", "nakakainis", "ang hirap", "i give up" |
| `neutral` | default |

### 4. Fallback Response System

For common questions, the local knowledge base returns curated answers directly without an API call, keeping response times fast on low-bandwidth connections. The built-in coverage includes Grade 7 through early college topics such as algebra, trigonometry, calculus, statistics, biology, chemistry, physics, English writing, research writing, Filipino grammar, Philippine history, economics, and government. The Hugging Face API (`facebook/bart-large-cnn`) is called only for questions not covered by the built-in responses.

**Flow:**

```
User question
    │
    ▼
detectSubject() + detectQuestionType() + detectSentiment()
    │
    ▼
Is it a known question? ──Yes──▶ Return curated answer (fast)
    │
    No
    ▼
HUGGINGFACE_TOKEN set? ──No──▶ Return generic subject fallback
    │
    Yes
    ▼
Hugging Face API (15s timeout)
    │
    ├─ Success ──▶ Return API response
    └─ Fail / Timeout ──▶ Return generic subject fallback
```

---

## CI/CD Pipeline

This project uses a single GitHub Actions workflow (`main.yml`) for automated code
quality checks, security scanning, image builds, and deployment. Deployment only
runs after every check ahead of it passes — there is no path that skips a failing
gate. See [cicd-documentation.md](./cicd-documentation.md) for the full breakdown.

### Pipeline Stages
1. **Lint** — ESLint on backend and frontend (blocking)
2. **Test** — Jest backend tests (Node 18 & 20 matrix) and Jest + React Testing Library frontend tests (blocking)
3. **Security** — `npm audit` (HIGH/CRITICAL blocking) + gitleaks secret scanning (blocking)
4. **Build** — Docker image builds for both services + Trivy image scan (CRITICAL blocking), then pushed to GHCR
5. **Deploy** — Railway deploy to staging (`development` branch) or production (`main` branch), gated behind an automated `/api/health` check
6. **Post-deploy verification** — API smoke test (`/api/profiles`) and a Playwright UI smoke test against the live URL, plus the last 20 lines of Railway logs pulled into the job summary
7. **Uptime monitoring** — separate `monitor.yml` workflow polls production `/api/health` every 30 minutes, independent of deploys

### Running a Workflow Manually
1. Go to the **Actions** tab on GitHub
2. Select **BrainBytes CI/CD**
3. Click **Run workflow**, optionally choosing `staging` or `production` to force a deploy after CI passes

## Monitoring

BrainBytes exposes Prometheus metrics via `prom-client` and ships a full
local monitoring stack (Prometheus, Node Exporter, cAdvisor, Grafana)
alongside the existing `docker-compose.yml`. See
[monitoring-docs/](./monitoring-docs/) for the full write-up — architecture,
a catalog of every custom metric, a PromQL query reference, alert rule
documentation (both Prometheus's and Grafana's), Grafana's 5 dashboards,
and why this runs locally/on a VM rather than as extra Railway services.

```bash
docker compose up -d --build backend prometheus node-exporter cadvisor grafana
open http://localhost:9090          # Prometheus UI
open http://localhost:3001          # Grafana (admin / see .env)
curl http://localhost:3000/metrics  # raw backend metrics

cd monitoring && npm install && node simulate-traffic.js normal

# Simple dashboard (static HTML, queries Prometheus's API directly)
open dashboards/overview.html
```

## Operations

Week 11 adds performance testing, troubleshooting, and resource
management on top of the monitoring stack above. See
[operations-docs/](./operations-docs/) for baselines/SLOs/load test
results, a troubleshooting guide with two real worked incidents, and a
database cleanup script.

```bash
# Progressive load test (normal -> high-load -> stress)
docker run --rm -i --network host -e BASE_URL=http://localhost:3000 \
  grafana/k6 run - < load-testing/k6-load-test.js

# Database cleanup (dry run by default, --confirm to actually delete)
docker compose exec backend node scripts/cleanup.js
```

Draft Terminal Assessment materials (system architecture, DevOps summary,
documentation inventory, presentation outline, full demo plan) are kept
outside this repository, per the course guide's submission guidelines --
they're presentation-prep artifacts, not technical documentation of the
running system. Collated separately for a Google Drive submission
alongside this repo's link.

## Week 3 Enhancements: Chat Persistence and Container Readiness

Week 3 focuses on complete chat functionality, database-backed message history, cross-platform support, container optimization, and container communication testing.

### Complete Chat Functionality

- The frontend chat interface sends user messages to the backend through `POST /api/messages`.
- The backend saves both the student message and the AI response in MongoDB Atlas.
- The frontend retrieves conversation history through `GET /api/messages`.
- Messages are separated by `profileId`, so each student profile has its own chat history.
- The UI includes typing feedback while the AI response is loading.

### Message Persistence

The `messages` collection stores every chat entry with:

- `text`
- `isUser`
- `subject`
- `questionType`
- `sentiment`
- `profileId`
- `createdAt`

For Week 3 database best practices, the backend now includes:

- Required and trimmed message text
- 1000-character message limit
- ObjectId validation for profile-based routes
- Indexed message history queries using `profileId` and `createdAt`
- Optional `limit` and `skip` query parameters for message history pagination

### Cross-Platform Support

The frontend uses responsive CSS media queries so the same app works across desktop and mobile browser widths. The chat panel, dashboard cards, subject filter, profile section, notes, and flashcards adjust for smaller screens.

### Container Optimization

The Docker setup includes:

- `.dockerignore` files for frontend and backend image cleanup
- Non-root users inside both containers
- Restart policy: `unless-stopped`
- Resource limits for frontend and backend containers
- Health checks for backend and frontend readiness

### Container Communication Testing

Run these checks while Docker Compose is active:

```bash
docker-compose ps
curl http://localhost:3000/api/health
curl http://localhost:8080
docker-compose exec backend node tests/chat.test.js
```

Expected result:

- Backend health endpoint returns `status: "ok"`
- Frontend serves the Next.js app on port `8080`
- Backend test confirms chat messages are saved and retrieved from MongoDB Atlas

## Week 5 Changes

- Added `.github/workflows/main.yml` — CI pipeline with lint, security, test, and build jobs
- Added ESLint configuration for backend and frontend
- Added Prettier formatting configuration for backend and frontend

## Week 7 Changes (post Milestone 2 teacher review)

- Merged `main.yml` and `deploy.yml` into a single pipeline so deployment is a hard dependency of lint/test/security passing, not a parallel, disconnected workflow
- Removed the `\|\| true` overrides on ESLint and `npm audit` — both now fail the pipeline instead of only reporting
- Added gitleaks secret scanning and Trivy container image scanning to the pipeline (previously missing entirely)
- Upgraded both Dockerfiles from `node:14-alpine` to `node:20-alpine`, closing 68 known base-image CVEs and matching the Node version already used in CI
- Added an automated post-deploy health check (`/api/health` polling) that fails the deployment if the service doesn't come up healthy within 150s
- Documented, rather than silently left inaccurate, that Railway rebuilds from source and does not consume the CI `build` job's Docker image — see the "known limitations" section in [cicd-documentation.md](./cicd-documentation.md)
- Fixed a CRITICAL NoSQL injection vulnerability in `mongoose` (upgraded 6.x → 9.7.4) and ~20 CVEs in `axios` (upgraded → 1.18.1) on both services, surfaced once `npm audit` started actually blocking instead of being silenced
- Upgraded frontend `next` (12 → 16.2.10) and `react`/`react-dom` (17 → 18.2.0) — no security patches exist below Next 15.5.18/16.2.6
- Added `backend/railway.json` and `frontend/railway.json` to declare build/healthcheck/restart config as code instead of dashboard-only settings
- Added a post-deploy API smoke test and an automated Playwright UI smoke test, run against the live URL immediately after every deploy
- Added `.github/workflows/monitor.yml` — scheduled `/api/health` check every 30 minutes, independent of deploys, to catch outages between pushes
- Both service images are now pushed to GHCR after passing the Trivy scan (Railway still builds from source and does not yet consume these images — documented as a known gap, not silently left inconsistent)
- Deploy jobs now pull the last 20 lines of Railway logs into the GitHub Actions step summary for quick visibility without leaving the Actions tab
- Investigated pipeline-triggered rollback rather than assuming it was buildable: the Railway CLI has no command to redeploy an arbitrary older deployment, so rollback stays a manual, documented, dashboard-only step

## Week 9 Changes (Prometheus Setup and Basic Metrics Documentation)

- Added `backend/metrics.js` — 9 custom Prometheus metrics via `prom-client` (5 Counters, 1 Gauge, 3 Histograms), covering HTTP traffic, AI response times, active sessions, and mobile/data-usage tracking
- Instrumented `backend/server.js` with a request-timing middleware, a `/metrics` endpoint, and metric calls inside the `POST /api/messages` handler
- Added `monitoring/prometheus.yml` — scrape configs for the backend, Node Exporter, and cAdvisor, with relabeling, per-job scrape intervals/timeouts, and sample/label limits
- Added `monitoring/alert_rules.yml` — 8 alert rules (availability, error rates, slow AI responses, resource usage)
- Added `monitoring/recording_rules.yml` — 5 recording rules for frequently used queries
- Added `prometheus`, `node-exporter`, and `cadvisor` services to `docker-compose.yml`
- Added `monitoring/simulate-traffic.js` — a traffic simulator with 4 scenarios (normal, high-load, error-spike, resource-pressure) since the app has no real users yet
- Added `monitoring/dashboards/overview.html` — a simple static dashboard that queries Prometheus's HTTP API directly, no Grafana needed
- Added `monitoring-docs/` — architecture diagram, metrics catalog, PromQL query reference, alert documentation, Philippine-context notes, and screenshot evidence

## Week 10 Changes (Advanced Dashboard Creation and Documentation)

- Added `grafana` service to `docker-compose.yml`, with the Prometheus data source and all dashboards provisioned as code (no manual UI setup) under `monitoring/grafana/`
- Added 5 Grafana dashboards as provisioned JSON: System Overview, Application Performance, User Experience, Error Analysis, Resource Optimization — with 3 template variables (`$route`, `$service`, `$instance`), a deployment annotation layer, and the required advanced panel types (multi-threshold stat, heatmap, state timeline, bar gauge)
- Added `monitoring/grafana/provisioning/alerting/` — 8 Grafana alert rules: 2 layered warning/critical pairs (error rate, host CPU) plus 4 business-level alerts (AI response time degradation, no active sessions, elevated question failure rate distinct from HTTP-level errors)
- Fixed a real cAdvisor/Docker Desktop incompatibility found while building this (containerd snapshotter storage driver breaks cAdvisor's per-container identification) — documented in `monitoring-docs/architecture.md`, dashboards adjusted to use host-level metrics where this mattered
- Added `monitoring-docs/dashboard-catalog.md`, `grafana-alerting.md`, and `demo-plan.md`; extended `metrics-catalog.md` with a metric dictionary (normal ranges / unusual values) and `architecture.md` with the Grafana layer, retention, and security notes

## Week 11 Changes (Basic Operations, Terminal Assessment Draft)

- Added `load-testing/k6-load-test.js` — a progressive k6 load test (normal → high-load → stress) against `/api/messages`; real run: 1440 requests, 0% failures, p95 = 120.89ms, both SLO thresholds passed
- Added `operations-docs/performance.md` — baselines, KPIs, the Performance Monitoring Pyramid and RED/USE method mapped onto the existing Grafana dashboards, SLI/SLOs, and an honest note that the load test's AI calls mostly hit the local knowledge base or the fallback path (Hugging Face was unreachable from this dev environment — a DNS-specific outage, confirmed with a control lookup), not the real model
- Added `operations-docs/troubleshooting.md` — the troubleshooting process plus three real worked incidents: a deliberately-triggered bad `MONGODB_URI` (found Docker's healthcheck reports "healthy" even though `/api/health` never reaches `database: "connected"`), a deliberately-triggered memory-pressure test that produced a real OOM kill and crash-restart loop, and a Hugging Face outage discovered by accident while load testing
- Added `operations-docs/resource-management.md` — confirmed the existing per-service CPU/memory limits in `docker-compose.yml` are actually enforced (live `docker stats` snapshot, not just configured), documented Railway/Atlas free-tier limits, ran a real `docker system prune` (15.17GB reclaimed), and added `backend/scripts/cleanup.js`, a dry-run-safe DB cleanup script that found 566 real orphaned message documents in Atlas (profile deletion doesn't cascade)
- Prepared draft Terminal Assessment materials (System Architecture Document, DevOps Implementation Summary, Technical Documentation Inventory, Presentation Outline, full-system Demo Plan) for Week 12 — kept outside this repository per the course guide's submission guidelines (for a Google Drive submission alongside the repo link), honest about open gaps (no single up-to-date architecture diagram yet; two leftover test rows in Atlas from this week's testing; HTTP status codes and the healthcheck don't distinguish real failures — found, documented, not yet fixed since both are wider than this week's operations scope)

