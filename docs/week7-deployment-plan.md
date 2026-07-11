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

### Container Security

- Both containers run as non-root appuser.
- No secrets baked into Docker images.
- Base image upgraded from node:14-alpine to node:20-alpine to close the 68 vulnerabilities (alpine 3.17.3 base) found by the Week 4 Trivy scan and to match the Node version already validated by the CI test matrix.
- Trivy now runs automatically in the CI `build` job against both service images on every push — CRITICAL findings fail the build, HIGH findings are written to an artifact report. This replaces the earlier one-off manual scan (`trivy-backend-result.txt` / `trivy-frontend-result.txt`), which is no longer committed to the repo since it goes stale immediately after the base image changes.
- Gitleaks secret scanning runs in the CI `security` job against the full commit history on every push.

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
- [ ] BACKEND_HEALTH_URL variable set on both the staging and production GitHub Environments

### Deployment Flow

push to development branch
└── Lint + Backend Tests + Frontend Tests + Security scan (parallel)
└── Build images + Trivy scan (must pass, CRITICAL-blocking)
└── Deploy to Staging (Railway)
├── railway up --service brainbytes-ai
├── railway up --service glistening-endurance
└── poll /api/health until "ok" (fails deploy after 150s if unhealthy)

push to main branch
└── Lint + Backend Tests + Frontend Tests + Security scan (parallel)
└── Build images + Trivy scan (must pass, CRITICAL-blocking)
└── Deploy to Production (Railway)
├── railway up --service brainbytes-ai
├── railway up --service glistening-endurance
└── poll /api/health until "ok" (fails deploy after 150s if unhealthy)

This is a change from the earlier two-workflow setup, where `deploy.yml` ran independently of `main.yml` and could deploy even if lint/security failed. The pipeline is now a single workflow (`main.yml`) where deployment is a hard dependency of every check above passing. See [cicd-documentation.md](../cicd-documentation.md) for the full job graph.

### Rollback Procedure

1. Go to railway.app → project → service
2. Click Deployments tab
3. Find last known-good deployment
4. Click three-dot menu → Rollback to this deployment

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
| Frontend loads | Frontend URL | BrainBytes UI visible | No — manual smoke test |
| Profile creation | POST /api/profiles | Profile returned | No — manual smoke test |
| Chat response | POST /api/messages | AI response returned | No — manual smoke test |

Automating the remaining three checks (e.g. a lightweight post-deploy smoke-test script hitting the live URL) is listed as future work in [cicd-documentation.md](../cicd-documentation.md).

---

## 6. Operational Procedures

### Viewing Logs

Railway dashboard → project → service → Logs tab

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