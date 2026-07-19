# BrainBytes CI/CD Documentation

## Overview

BrainBytes uses a single GitHub Actions workflow file, `.github/workflows/main.yml`, that runs the full path from code push to production deployment. Earlier versions of this project split CI (`main.yml`) and CD (`deploy.yml`) into two independent workflow files. That split meant lint/test/security failures in `main.yml` had **no effect** on whether `deploy.yml` deployed the code — the two workflows triggered off the same push event but never actually depended on each other. The workflow was merged into one file so that every deployment is a hard downstream dependency of every quality gate passing first.

| File | Purpose |
|---|---|
| `main.yml` | The entire pipeline — lint, test, security, secret scan, build, image scan, and deploy — as one dependency graph |

---

## Pipeline Flow

```
push / PR
    │
    ├── lint ─────────────────────────┐
    ├── test-backend (Node 18 + 20) ──┤
    ├── test-frontend ────────────────┤──→ build (Docker images + Trivy scan + push to GHCR) ──→ deploy-staging   (branch: development)
    └── security (audit + gitleaks) ──┘                                                       └─→ deploy-production (branch: main)
                                                                                                    │
                                                                                                    ├── wait for /api/health
                                                                                                    ├── post-deploy API smoke test
                                                                                                    └── post-deploy UI smoke test (Playwright)
```

Every job in the first four columns must pass before `build` runs. `build` must pass (including the Trivy scan) before either deploy job runs. There is no path from a push to a live deployment that skips a failing check.

**Triggers:**
- Push to `main`, `development`, `week-5`, `week-6`, or `week-7`
- Pull requests targeting `main`
- Manual trigger via the Actions tab, with an optional `environment` input (`staging` / `production`) to force a deploy after CI passes on a non-default branch

---

## Jobs

| Job | What it does | Blocks downstream on failure? |
|---|---|---|
| `lint` | Runs ESLint on backend (`.js`) and frontend (`.js`, `.jsx`); uploads reports as artifacts | **Yes** — no more `\|\| true` override |
| `test-backend` | Runs Jest + Supertest on Node 18 and Node 20 via a matrix; uploads coverage | Yes |
| `test-frontend` | Runs React Testing Library tests on Node 20; uploads coverage | Yes |
| `security` | Runs `npm audit --audit-level=high` on backend and frontend, and `gitleaks` secret scanning across the commit history | **Yes** — audit no longer silenced with `\|\| true`; a leaked key or a HIGH/CRITICAL CVE in a dependency now fails the job |
| `build` | Builds backend and frontend Docker images, verifies `docker compose config`, runs Trivy against both images, then pushes both to GitHub Container Registry (GHCR) | CRITICAL vulnerabilities fail the job before anything is pushed; HIGH vulnerabilities are written to an artifact report but don't block (see note below) |
| `deploy-staging` | Deploys both services to Railway staging, polls `/api/health` until healthy, then runs a post-deploy API smoke test and a Playwright UI smoke test against the live URLs | Only runs if `build` passed, and only on the `development` branch (or manual dispatch) |
| `deploy-production` | Same as above, targeting production, gated on the `main` branch | Only runs if `build` passed |

**Why CRITICAL blocks but HIGH doesn't:** a hard "zero HIGH vulnerabilities" gate on a Node base image is unrealistic to keep green continuously and would make the pipeline flaky for reasons outside this project's control. CRITICAL findings fail the build; HIGH findings are visible in the `trivy-reports` artifact every run so they aren't silently ignored, just not build-blocking. This replaces the old approach of manually running Trivy once and committing static `trivy-backend-result.txt` / `trivy-frontend-result.txt` files to the repo root — those are now generated fresh on every build instead.

---

## What the `build` job's Docker images are actually used for

The images built in the `build` job (`brainbytes-backend:ci`, `brainbytes-frontend:ci`) are scanned with Trivy and then pushed to GHCR at `ghcr.io/<owner>/brainbytes-ai-backend` and `ghcr.io/<owner>/brainbytes-ai-frontend`, tagged both `:latest` and `:<commit-sha>`.

**Important limitation, still stated plainly:** pushing to GHCR is only half of the registry-based deployment recommendation. **Railway still does not pull these images.** The `deploy-staging`/`deploy-production` jobs upload raw source to Railway via `railway up`, and Railway performs its own independent build from that source — it does not consume the image pushed to GHCR in the same run. So the scanned image now exists somewhere durable and versioned (useful on its own for traceability — "what did commit X's image actually contain"), but it still isn't the literal artifact that ends up running in production.

Closing this fully requires reconfiguring the Railway services to deploy from the GHCR image instead of building from source — a live production reconfiguration that needs to happen deliberately with someone watching, not as an unattended pipeline change. Tracked as planned future work below.

---

## Railway Environments

BrainBytes deploys to Railway with two environments:

| Environment | Branch | Services |
|---|---|---|
| Staging | `development` | brainbytes-ai, glistening-endurance |
| Production | `main` | brainbytes-ai, glistening-endurance |

The MongoDB service runs inside Railway's internal network and is not exposed publicly. It is reachable from the backend via the `MONGODB_URL` variable automatically set by Railway.

### Required GitHub Environment variables: `BACKEND_HEALTH_URL` and `FRONTEND_URL`

The post-deploy health check and smoke tests need to know the public URLs for each environment. Set these once per GitHub Environment (**Settings → Environments → staging / production → Variables**):

| Environment | Variable | Value |
|---|---|---|
| `production` | `BACKEND_HEALTH_URL` | `https://brainbytes-ai-production.up.railway.app` |
| `production` | `FRONTEND_URL` | `https://glistening-endurance-production-6f40.up.railway.app` |
| `staging` | `BACKEND_HEALTH_URL` | the staging backend's Railway public URL (grab it from the Railway dashboard after the first staging deploy) |
| `staging` | `FRONTEND_URL` | the staging frontend's Railway public URL |

Without `BACKEND_HEALTH_URL` set, the health-check step has nothing to curl and the deploy job will fail on that step — that's intentional, so a missing health URL is visible instead of silently skipped. Same reasoning applies to `FRONTEND_URL` and the post-deploy UI test.

The `monitor.yml` scheduled workflow (see below) also reads `BACKEND_HEALTH_URL` from the `production` environment.

---

## Post-Deploy Verification

Both `deploy-staging` and `deploy-production` run three checks after `railway up`, in order — each one gates the next:

1. **Backend health check** — polls `/api/health` every 15s for up to 150s, failing the job if the backend never reports `"status":"ok"`. `/api/health` returns HTTP 503 with `"status":"degraded"` whenever MongoDB isn't connected, so this gate now fails fast on a real DB connection issue instead of always seeing `"ok"` (see the worked incident in `operations-docs/troubleshooting.md`).
2. **Post-deploy API smoke test** — `curl`s `/api/profiles` and confirms the response is a JSON array, catching cases where the backend is "healthy" but a specific route is broken.
3. **Post-deploy UI smoke test** — a Playwright test (`frontend/e2e/homepage.spec.js`) that loads the live frontend URL in a real headless browser and checks the homepage heading renders. This is deliberately one test, not a full suite — it exists to catch "the frontend deployed but shows a blank page or a build error," not to replace proper end-to-end coverage.

## Scheduled Uptime Monitoring

`.github/workflows/monitor.yml` runs independently of deploys, on a cron schedule (every 30 minutes), and polls production's `/api/health`. It fails loudly (a red run in the Actions tab) if the backend doesn't respond or reports itself unhealthy between deployments — this is what actually detects an outage that isn't caused by a deploy, e.g. a Railway restart, a MongoDB Atlas connectivity issue, or the Hugging Face API going down.

**Cost tradeoff, stated explicitly:** 30 minutes was chosen deliberately conservative. The Railway free tier relies on services sleeping after ~10 minutes of no traffic to stay inside the $5/month credit; polling more frequently would keep the backend awake continuously and burn through that budget faster. If cost isn't a concern, tighten the cron schedule in `monitor.yml`.

## Infrastructure as Code: `railway.json`

`backend/railway.json` and `frontend/railway.json` declare each service's build method, healthcheck path, and restart policy as a committed file instead of purely dashboard clicks. Railway auto-detects and applies these on deploy. This doesn't cover everything (resource limits, environment variables, and initial service creation are still dashboard-only), but the build/deploy behavior itself is now version-controlled.

---

## Dependency Security Fixes (post-MS2-review)

Removing the `\|\| true` override didn't just change the pipeline's behavior — it immediately surfaced real, previously-silent vulnerabilities:

- **Backend: `mongoose` had a CRITICAL NoSQL injection vulnerability** (improper `$nor` sanitization in `sanitizeFilter`). Upgraded to `9.7.4`.
- **Backend and frontend: `axios` was pinned at `0.24.0`** (2021), vulnerable to roughly twenty CVEs including SSRF and credential leakage. Upgraded to `1.18.1` on both.
- **Frontend: `next` was on `12.0.0`.** No security patches exist for the 12.x/13.x/14.x lines — only `15.5.18+`/`16.2.6+` close the disclosed authorization-bypass, SSRF, and cache-poisoning CVEs from Next.js's May 2026 security release. Upgraded to `16.2.10`, which required upgrading `react`/`react-dom` `17 → 18.2.0` alongside it (Next 16 will not build on React 17 — confirmed by testing, not assumed).
- The mongoose upgrade initially broke 24 of 37 backend tests. Root cause: `server.js` was passing `useNewUrlParser`/`useUnifiedTopology` to `mongoose.connect()` — options that used to be silently ignored but are now hard-rejected (`MongoParseError`) by the modern MongoDB driver. Removed both. `__tests__/api.test.js` was also hardened to wait for the mongoose connection to actually be ready before running tests, instead of relying on command-buffering timing.

Both `backend` and `frontend` now pass `npm audit --audit-level=high` cleanly (backend: 0 vulnerabilities at any severity; frontend: 0 HIGH/CRITICAL, 11 low/moderate remaining in Jest 27's dependency chain — devDependency-only, not shipped to users).

---

## Repository Secrets

### GitHub Secrets

| Secret Name | Description |
|---|---|
| `RAILWAY_TOKEN_STAGING` | Railway project token for the staging environment |
| `RAILWAY_TOKEN_PRODUCTION` | Railway project token for the production environment |

### Railway Environment Variables (set in Railway dashboard)

| Variable | Service | Value |
|---|---|---|
| `MONGODB_URL` | Backend | Auto-set by Railway when MongoDB service is linked |
| `HUGGINGFACE_TOKEN` | Backend | API token from huggingface.co |
| `NODE_ENV` | Backend | `production` |
| `PORT` | Backend | `3000` |
| `NEXT_PUBLIC_API_URL` | Frontend | Backend Railway public URL |

**How to add GitHub secrets:**
1. Go to your repository **Settings**
2. Click **Secrets and variables** → **Actions**
3. Click **New repository secret**
4. Enter the name and value exactly as shown above
5. Click **Add secret**

**How to add Railway environments in GitHub:**
1. Go to your repository **Settings** → **Environments**
2. Create environments named `staging` and `production`
3. Add the `BACKEND_HEALTH_URL` and `FRONTEND_URL` variables to each (see table above)
4. Optionally add required reviewers for production

---

## Running the Workflow Manually

1. Go to your repository on GitHub
2. Click the **Actions** tab
3. Select **BrainBytes CI/CD** from the left sidebar
4. Click **Run workflow**
5. Select the branch, and optionally set the **environment** input to `staging` or `production` to force a deploy once CI passes
6. Click **Run workflow** to confirm

---

## Rollback Procedure

Rollback is still a manual, dashboard-only action — the pipeline does not perform automated rollback:

1. Go to [railway.app](https://railway.app) → your project
2. Click the affected service (`brainbytes-ai` or `glistening-endurance`)
3. Click the **Deployments** tab
4. Find the last known-good deployment
5. Click the three-dot menu (⋯) → **Rollback to this deployment**

Railway will immediately re-deploy the previous image without a code change.

**Why this isn't automated from the pipeline:** there is no `railway rollback <deployment-id>` CLI command. `railway redeploy` only re-runs the *current* deployment again — it can't target an older one. The only way to roll back to a specific prior deployment is the dashboard action above, or Railway's GraphQL API directly (which would need careful testing against a real account before being trusted in an unattended pipeline). This was checked deliberately rather than assumed — see Known Limitations below.

Both deploy jobs now pull the last 20 lines of the backend's Railway logs into the GitHub Actions step summary automatically (`railway logs --service brainbytes-ai --lines 20`), so a quick check no longer requires opening the Railway dashboard — full log history still lives there, this is just a fast first look.

---

## Branch Protection Rules

1. Go to **Settings** → **Branches** → **Add rule**
2. Branch name pattern: `main`
3. Enable:
   - Require a pull request before merging
   - Require status checks to pass before merging (`lint`, `test-backend`, `test-frontend`, `security`, `build`)
   - Require branches to be up to date before merging
4. Click **Save changes**

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Lint job fails | Check `eslint-reports` artifact for specific errors — this now blocks the pipeline, it is no longer report-only |
| Backend tests fail | Run `cd backend && npm test` locally to reproduce |
| Frontend tests fail | Run `cd frontend && npm test` locally to reproduce |
| Security job fails on `npm audit` | Review `security-reports` artifact; run `npm audit fix`. This now blocks the pipeline on HIGH/CRITICAL findings. |
| Security job fails on gitleaks | A secret was detected in the diff — rotate the exposed credential immediately, then remove it from history before re-pushing |
| Build job fails on Trivy (CRITICAL) | Check the `trivy-reports` artifact; usually means the `node:20-alpine` base image needs a `docker pull`/rebuild to pick up patched OS packages |
| Build job fails on Docker build | Run `docker-compose build` locally to reproduce |
| Deploy job fails — token error | Confirm `RAILWAY_TOKEN_STAGING` / `RAILWAY_TOKEN_PRODUCTION` secrets are set correctly |
| Deploy job fails on health check | Confirm `BACKEND_HEALTH_URL` is set for that GitHub Environment; check the "Recent Backend Logs" section of the run's step summary, or Railway's **Logs** tab, for startup errors |
| Deploy job fails on API smoke test | `/api/profiles` isn't returning a JSON array — check Railway logs, likely a MongoDB connection issue post-deploy |
| Deploy job fails on UI smoke test | Confirm `FRONTEND_URL` is set for that GitHub Environment; the frontend may have deployed but failed to build/render — check Railway logs for the frontend service |
| Build job fails on GHCR push | Confirm the `build` job still has `permissions: packages: write` — GHCR pushes need that scope on `GITHUB_TOKEN` |
| `monitor.yml` run fails | Production is actually down, or `BACKEND_HEALTH_URL` isn't set on the `production` GitHub Environment — check both before assuming an outage |
| MongoDB not connecting | Check `MONGODB_URL` variable on the backend Railway service |
| AI responses failing | Check `HUGGINGFACE_TOKEN` is valid and not expired |

---

## Known Limitations / Planned Future Work

These are gaps identified during the Milestone 2 review that are tracked but not yet implemented:

- **Railway still doesn't deploy from the GHCR image.** Images are built, scanned, and pushed to GHCR now, but `railway up` still triggers Railway's own build from source in the same run. Closing this needs a live reconfiguration of the Railway services (switch from "build from repo" to "deploy from registry image"), done deliberately with someone watching, not blind from a pipeline change.
- **Pipeline-triggered rollback:** confirmed via Railway's own CLI docs that no command exists to redeploy an arbitrary older deployment (`railway redeploy` only repeats the current one). Building this would mean calling Railway's GraphQL API directly with a specific deployment ID — not attempted here since it needs testing against a real account before it belongs in an unattended pipeline. Rollback stays dashboard-only for now.
- **Auto-scaling is not available on the current plan.** Railway's autoscaler (CPU-based instance scaling) is a Pro-tier feature ($20/month); this project is on the free/Hobby tier. Manually setting a fixed replica count is possible even on Hobby, but that's redundancy, not elasticity. Upgrading plans is a cost decision, not a pipeline change.
- **Web application firewall in front of the backend.** Railway's free/Hobby tier has no built-in WAF product; adding one means fronting the public URL with a separate service (e.g., Cloudflare) and re-pointing DNS/CNAME, which is an infrastructure change outside the pipeline itself and wasn't attempted without setting up and testing that separate account first.
- **Full E2E test coverage.** The Playwright test added post-MS2-review covers one smoke-level check (homepage renders); it is not a substitute for a real end-to-end suite covering chat, profiles, flashcards, and notes.
