# System Architecture Document

Draft for the Week 11 Terminal Assessment submission. Consolidates what
already exists across this repository rather than re-describing it --
most sections here are short and point at the detailed source of truth.

## Overview

BrainBytes is a containerized AI tutoring app: a Next.js frontend, a
Node.js/Express backend, MongoDB Atlas for storage, and a Prometheus +
Grafana monitoring stack, deployed to Railway.

## Components

| Component | What it is | Where it's documented |
|---|---|---|
| Frontend | Next.js chat UI | `frontend/`, `README.md` |
| Backend | Express API (`/api/messages`, `/api/profiles`, `/api/materials`, `/api/flashcards`) | `backend/server.js` |
| AI integration | Local knowledge base first, Hugging Face (`facebook/bart-large-cnn`) as fallback, then a canned per-subject response if that also fails | `backend/aiService.js` |
| Database | MongoDB Atlas (cloud, free M0 tier) | `README.md` |
| Monitoring | Prometheus, Grafana, Node Exporter, cAdvisor | `monitoring-docs/architecture.md` |
| CI/CD | GitHub Actions → Railway | `cicd-documentation.md` |

## How components interact

```
Student browser --HTTP--> Frontend (Next.js) --API calls--> Backend (Express)
                                                                  |
                                          +-----------------------+-----------------------+
                                          |                                                |
                                MongoDB Atlas (cloud)                    Hugging Face API (fallback AI)
```
Prometheus separately **pulls** metrics from the backend, Node Exporter,
and cAdvisor; Grafana queries Prometheus. Full detail (including the pull
model, retention, and a known cAdvisor limitation on this dev setup) is
already written up in `monitoring-docs/architecture.md` -- not repeated
here.

## Cloud deployment configuration

- **Frontend + backend:** Railway, one service each, building from source
  on push to `development` (staging), `main`, or
  `terminal-assessment-submission` (production), gated behind an
  `/api/health` check. Declared as code in `backend/railway.json` and
  `frontend/railway.json`.
- **Database:** MongoDB Atlas, connected via `MONGODB_URI`, not
  co-located with the app containers.
- **Monitoring stack:** Prometheus/Grafana/exporters run via Docker
  Compose only (locally and in CI) -- **not** deployed to Railway, since
  Railway doesn't expose the host or Docker socket that Node Exporter and
  cAdvisor need. Documented as a deliberate scope decision, not a gap, in
  `monitoring-docs/architecture.md`.

Full pipeline mechanics (jobs, environments, secrets, rollback) are in
`cicd-documentation.md`.

## Diagram

![System architecture diagram](screenshots/system-architecture.png)

Consolidated diagram covering the whole system: Student Browser →
Frontend/Backend on Railway, MongoDB Atlas and Hugging Face as external
services, GitHub Actions (CI/CD, separate from Railway since it runs on
GitHub's own infrastructure) deploying on push and `monitor.yml` polling
`/api/health`, and the local Docker Compose monitoring stack (Node
Exporter, cAdvisor, Prometheus, Grafana) scraping the backend's
`/metrics` endpoint.

Two older, narrower diagrams still exist in the repo and are kept for
history rather than deleted:

- `architecture.png` (repo root) -- titled "Initial Container
  Architecture," from early in the project. Stale in places (backend
  port shown as 5000, now 3000; AI integration shown as generic "Mock
  AI / External AI API").
- `monitoring-docs/architecture.png` -- covers the monitoring/metrics-
  collection layer only (Week 9).
