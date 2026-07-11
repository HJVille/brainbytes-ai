# BrainBytes AI Tutoring Platform — Week 7 Cloud Deployment Plan

**Platform:** Railway.app
**Author:** HJVille
**Date:** June 2026

---

## 1. Environment Architecture

### Architecture Overview
Internet
│
▼ (HTTPS — auto-provisioned SSL by Railway)
[Railway Project: BrainBytes-AI-Tutor]
│
├── Service: brainbytes-ai (backend)
│     └── Node.js/Express container
│         Public URL: https://brainbytes-ai-production.up.railway.app
│         Internal port: 3000
│
├── Service: glistening-endurance (frontend)
│     └── Next.js container
│         Public URL: https://glistening-endurance-production-6f40.up.railway.app
│         Internal port: 3000
│
└── Service: MongoDB
Internal: mongodb.railway.internal:27017
Not exposed publicly
### Data Flow

1. Student browser sends HTTPS requests to the Railway frontend URL.
2. Railway edge layer terminates TLS and forwards to the frontend container.
3. Next.js frontend calls the backend API via the Railway backend URL.
4. Backend handles requests, calls Hugging Face API for AI responses, reads/writes to MongoDB via internal network.
5. MongoDB is only reachable from within the Railway project internal network.

### Component Roles

| Component | Technology | Exposure | Port |
|---|---|---|---|
| Backend API | Node.js/Express (Docker) | Public HTTPS URL | 3000 |
| Frontend | Next.js (Docker) | Public HTTPS URL | 3000 |
| Database | MongoDB (Railway service) | Internal only | 27017 |

---

## 2. Resource Specifications

### Railway Free Tier Limits

| Resource | Limit | BrainBytes Usage |
|---|---|---|
| Monthly credit | $5 | ~$2–3 estimated |
| RAM per service | 512 MB | 256–400 MB each |
| CPU | Shared | Low baseline |
| Sleep after inactivity | Yes | Wakes on first request |

### Service Configuration

| Service | Root Directory | Port | Health Check |
|---|---|---|---|
| brainbytes-ai (backend) | /backend | 3000 | /api/health |
| glistening-endurance (frontend) | /frontend | 3000 | / |
| MongoDB | Railway-managed | 27017 | Internal |

### External Services

| Service | Purpose | Cost |
|---|---|---|
| Hugging Face API | AI tutoring responses | Free |
| GitHub Actions | CI/CD pipeline | Free |

---

## 3. Security Implementation

### Network Security

- All public endpoints use HTTPS with auto-renewed TLS certificates.
- MongoDB is not exposed to the public internet — accessible only within the Railway project internal network.
- Railway's internal networking is isolated per project.

### Environment Variable Management

| Variable | Service | Purpose |
|---|---|---|
| MONGODB_URL | Backend | Database connection (auto-set by Railway) |
| HUGGINGFACE_TOKEN | Backend | AI API access |
| NODE_ENV | Backend | Set to production |
| PORT | Backend | Set to 3000 |
| NEXT_PUBLIC_API_URL | Frontend | Points to backend Railway URL |

### GitHub Secrets

| Secret | Purpose |
|---|---|
| RAILWAY_TOKEN_STAGING | Railway project token for staging deploys |
| RAILWAY_TOKEN_PRODUCTION | Railway project token for production deploys |

### GitHub Environment Variables

| Variable | Environment | Purpose |
|---|---|---|
| BACKEND_HEALTH_URL | staging | Public backend URL polled by the post-deploy health check |
| BACKEND_HEALTH_URL | production | `https://brainbytes-ai-production.up.railway.app` |
| FRONTEND_URL | staging | Public frontend URL used by the post-deploy Playwright smoke test |
| FRONTEND_URL | production | `https://glistening-endurance-production-6f40.up.railway.app` |

### Container Security

- Both containers run as non-root appuser.
- No secrets baked into Docker images.
- Base image upgraded from node:14-alpine to node:20-alpine to close the 68 vulnerabilities (alpine 3.17.3 base) found by the Week 4 Trivy scan and to match the Node version already validated by the CI test matrix.
- Trivy now runs automatically in the CI `build` job against both service images on every push — CRITICAL findings fail the build, HIGH findings are written to an artifact report. This replaces the earlier one-off manual scan (`trivy-backend-result.txt` / `trivy-frontend-result.txt`), which is no longer committed to the repo since it goes stale immediately after the base image changes.
- Gitleaks secret scanning runs in the CI `security` job against the full commit history on every push.
- Both service images are now pushed to GHCR after passing the Trivy scan (`ghcr.io/<owner>/brainbytes-ai-backend`, `ghcr.io/<owner>/brainbytes-ai-frontend`). Railway does not yet deploy from these images — it still builds from source — so this closes half of the registry-based deployment gap, not all of it. See [cicd-documentation.md](../cicd-documentation.md) for the full explanation.
- `backend/railway.json` and `frontend/railway.json` declare build/healthcheck/restart config as committed files rather than dashboard-only settings.
- **Dependency vulnerabilities found once `npm audit` actually started blocking:** `mongoose` had a CRITICAL NoSQL injection vulnerability (upgraded 6.x → 9.7.4), and `axios` was pinned at a 2021 version with ~20 CVEs (upgraded → 1.18.1) on both services. Frontend's `next` (12 → 16.2.10) and `react`/`react-dom` (17 → 18.2.0) also required upgrading — no security patches exist below Next 15.5.18/16.2.6. All verified with the full test suites before committing; see [cicd-documentation.md](../cicd-documentation.md) for the full story including the root-cause bug the mongoose upgrade surfaced.

---

## 4. Deployment Procedures

### Prerequisites Checklist

- [x] Railway account created (GitHub login)
- [x] Railway project BrainBytes-AI-Tutor created
- [x] MongoDB service provisioned
- [x] Backend service linked to GitHub repo (/backend)
- [x] Frontend service linked to GitHub repo (/frontend)
- [x] All environment variables set
- [x] RAILWAY_TOKEN_STAGING and RAILWAY_TOKEN_PRODUCTION secrets added to GitHub
- [x] staging and production environments created in GitHub
- [x] BACKEND_HEALTH_URL variable set on the production GitHub Environment
- [ ] BACKEND_HEALTH_URL and FRONTEND_URL variables set on the staging GitHub Environment (staging is not currently provisioned on Railway — see note in Section 4)
- [ ] FRONTEND_URL variable set on the production GitHub Environment

### Deployment Flow

push to development branch
└── Lint + Backend Tests + Frontend Tests + Security scan (parallel)
└── Build images + Trivy scan + push to GHCR (must pass, CRITICAL-blocking)
└── Deploy to Staging (Railway)
├── railway up --service brainbytes-ai
├── railway up --service glistening-endurance
├── poll /api/health until "ok" (fails deploy after 150s if unhealthy)
├── post-deploy API smoke test (/api/profiles returns a JSON array)
└── post-deploy UI smoke test (Playwright loads the homepage)

push to main branch
└── Lint + Backend Tests + Frontend Tests + Security scan (parallel)
└── Build images + Trivy scan + push to GHCR (must pass, CRITICAL-blocking)
└── Deploy to Production (Railway)
├── railway up --service brainbytes-ai
├── railway up --service glistening-endurance
├── poll /api/health until "ok" (fails deploy after 150s if unhealthy)
├── post-deploy API smoke test (/api/profiles returns a JSON array)
└── post-deploy UI smoke test (Playwright loads the homepage)

Independent of deploys: monitor.yml polls production's /api/health every 30 minutes to catch outages between deployments.

This is a change from the earlier two-workflow setup, where `deploy.yml` ran independently of `main.yml` and could deploy even if lint/security failed. The pipeline is now a single workflow (`main.yml`) where deployment is a hard dependency of every check above passing. See [cicd-documentation.md](../cicd-documentation.md) for the full job graph.

### Rollback Procedure

1. Go to railway.app → project → service
2. Click Deployments tab
3. Find last known-good deployment
4. Click three-dot menu → Rollback to this deployment

This stays a manual, dashboard-only step. Checked deliberately rather than assumed: the Railway CLI has no command to redeploy an arbitrary older deployment (`railway redeploy` only repeats the current one), so scripting this into the pipeline would require calling Railway's GraphQL API directly — not attempted without testing it against a real account first.

---

## 5. Testing and Validation

### Pre-Deployment CI Gate

| Test Suite | Tool | Coverage |
|---|---|---|
| Backend unit tests | Jest | aiService.js functions |
| Backend integration tests | Jest + Supertest | All API endpoints |
| Frontend component tests | React Testing Library | ChatInput, SanitizedHtml |

### Post-Deployment Validation

| Check | URL | Expected | Automated? |
|---|---|---|---|
| Backend health | /api/health | {"status":"ok","database":"connected"} | Yes — polled by the `deploy-*` job; deployment fails if unhealthy after 150s |
| Backend API smoke test | GET /api/profiles | Returns a JSON array | Yes — runs right after the health check in the same deploy job |
| Frontend loads | Frontend URL | BrainBytes UI visible, homepage heading renders | Yes — Playwright smoke test (`frontend/e2e/homepage.spec.js`) run against the live URL |
| Production uptime | /api/health | Stays healthy between deploys | Yes — `monitor.yml`, polled every 30 minutes |
| Profile creation | POST /api/profiles | Profile returned | No — manual smoke test |
| Chat response | POST /api/messages | AI response returned | No — manual smoke test |

The remaining two manual checks (profile creation, chat response) are mutating operations against production data, so they were deliberately left out of the automated smoke test rather than having CI create and clean up real student profiles on every deploy. Full end-to-end coverage of those flows is listed as future work in [cicd-documentation.md](../cicd-documentation.md).

---

## 6. Operational Procedures

### Viewing Logs

Railway dashboard → project → service → Logs tab. The last 20 lines of backend logs are also pulled automatically into the GitHub Actions step summary at the end of every deploy job, for a quick first look without leaving the Actions tab.

### Monitoring

Railway dashboard → project → service → Metrics tab (CPU, memory, network)

### Routine Maintenance

- Weekly: Check Railway dashboard for service health and memory usage
- Monthly: Check usage against $5 credit, run npm audit, update dependencies

### Incident Response

| Issue | Resolution |
|---|---|
| Service crashed | Check Logs tab, fix code, push to redeploy |
| Database disconnected | Check MONGODB_URL variable on backend service |
| AI responses failing | Check HUGGINGFACE_TOKEN is valid |
| Deployment stuck | Check Deployments tab for build errors |

---

## 7. Cost Management

### Estimated Monthly Usage

| Service | Est. Memory | Est. Cost |
|---|---|---|
| Backend | ~300 MB | ~$0.90 |
| Frontend | ~250 MB | ~$0.75 |
| MongoDB | ~100 MB | ~$0.30 |
| **Total** | | **~$1.95/month** |

### Optimization Strategies

- Services sleep after inactivity — idle time costs nothing
- Keep only production active if credit runs low
- Avoid background jobs that keep services awake unnecessarily
- `monitor.yml`'s uptime check runs every 30 minutes rather than more frequently, specifically so it doesn't keep the backend permanently awake and erase the savings from sleep-when-idle

---

## 8. Philippine-Specific Deployment Considerations

### Performance Optimization

- Railway US West region selected for lowest latency from the Philippines (~150–200ms)
- Next.js production build minifies and code-splits JavaScript bundles
- AI fallback to local knowledge base when Hugging Face API is slow
- Chat input capped at 1,000 characters to keep payloads small

### Resilience

- restart: on-failure policy restarts crashed containers automatically
- Mongoose built-in reconnection handles temporary MongoDB drops
- Frontend shows loading spinner during slow backend responses (e.g. after sleep wake-up)

### Mobile-First

- Responsive CSS works on all screen sizes
- Railway HTTPS on port 443 — no ISP blocking issues
- No app installation required — runs in mobile browser

### Data Privacy

- No Philippine government IDs or financial data collected
- Environment variables encrypted at rest by Railway
- Secrets never exposed in logs or API responses
- Future improvement: add proper login/password authentication