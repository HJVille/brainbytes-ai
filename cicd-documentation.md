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
    ├── test-frontend ────────────────┤──→ build (Docker images + Trivy scan) ──→ deploy-staging   (branch: development)
    └── security (audit + gitleaks) ──┘                                       └─→ deploy-production (branch: main)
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
| `build` | Builds backend and frontend Docker images, verifies `docker compose config`, then runs Trivy against both images | CRITICAL vulnerabilities fail the job; HIGH vulnerabilities are written to an artifact report but don't block (see note below) |
| `deploy-staging` | Deploys both services to Railway staging, then polls `/api/health` until it reports `ok` (or fails after 150s) | Only runs if `build` passed, and only on the `development` branch (or manual dispatch) |
| `deploy-production` | Same as above, targeting production, gated on the `main` branch | Only runs if `build` passed |

**Why CRITICAL blocks but HIGH doesn't:** a hard "zero HIGH vulnerabilities" gate on a Node base image is unrealistic to keep green continuously and would make the pipeline flaky for reasons outside this project's control. CRITICAL findings fail the build; HIGH findings are visible in the `trivy-reports` artifact every run so they aren't silently ignored, just not build-blocking. This replaces the old approach of manually running Trivy once and committing static `trivy-backend-result.txt` / `trivy-frontend-result.txt` files to the repo root — those are now generated fresh on every build instead.

---

## What the `build` job's Docker images are actually used for

**Important limitation, stated plainly:** the images built in the `build` job (`brainbytes-backend:ci`, `brainbytes-frontend:ci`) are **not** the images that get deployed. They exist only to (a) prove the Dockerfiles still build cleanly and (b) give Trivy something to scan before code reaches `main`. The `deploy-staging`/`deploy-production` jobs upload raw source to Railway via `railway up`, and **Railway performs its own independent build from that source** — it does not pull the image built earlier in the same pipeline run.

This means the `build` job is a pre-flight verification/scan gate, not part of the actual deployment artifact chain. Making the built-and-scanned image the literal thing that ships would require pushing it to a container registry (e.g. GHCR) and reconfiguring Railway to deploy from that registry image instead of from source — a bigger infrastructure change than fits this milestone's timeline. It's tracked as planned future work below.

---

## Railway Environments

BrainBytes deploys to Railway with two environments:

| Environment | Branch | Services |
|---|---|---|
| Staging | `development` | brainbytes-ai, glistening-endurance |
| Production | `main` | brainbytes-ai, glistening-endurance |

The MongoDB service runs inside Railway's internal network and is not exposed publicly. It is reachable from the backend via the `MONGODB_URL` variable automatically set by Railway.

### Required GitHub Environment variable: `BACKEND_HEALTH_URL`

The post-deploy health check needs to know the public backend URL for each environment. Set this once per GitHub Environment (**Settings → Environments → staging / production → Variables**):

| Environment | Variable | Value |
|---|---|---|
| `production` | `BACKEND_HEALTH_URL` | `https://brainbytes-ai-production.up.railway.app` |
| `staging` | `BACKEND_HEALTH_URL` | the staging backend's Railway public URL (grab it from the Railway dashboard after the first staging deploy) |

Without this variable set, the health-check step has nothing to curl and the deploy job will fail on that step — that's intentional, so a missing health URL is visible instead of silently skipped.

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
3. Add the `BACKEND_HEALTH_URL` variable to each (see table above)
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

Railway will immediately re-deploy the previous image without a code change. This is a known gap — rollback triggered from the pipeline (e.g. `workflow_dispatch` running `railway rollback`) is listed as future work below.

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
| Deploy job fails on health check | Confirm `BACKEND_HEALTH_URL` is set for that GitHub Environment; check Railway **Logs** tab for startup errors |
| MongoDB not connecting | Check `MONGODB_URL` variable on the backend Railway service |
| AI responses failing | Check `HUGGINGFACE_TOKEN` is valid and not expired |

---

## Known Limitations / Planned Future Work

These are gaps identified during the Milestone 2 review that are tracked but not yet implemented:

- **Registry-based deployment:** push the `build` job's images to GHCR and reconfigure Railway to deploy from the registry image instead of triggering its own build from source. This would make the Trivy-scanned image the exact thing that ships, and remove Railway's redundant second build.
- **Pipeline-triggered rollback:** add a `workflow_dispatch` option that runs `railway rollback` via the CLI, so rollback doesn't require going into the Railway dashboard.
- **Auto-scaling:** Railway free tier does not currently have scaling rules configured; a traffic spike could exceed the container's memory limit.
- **Web application firewall in front of the backend.**
- **Automated post-deployment integration/monitoring tools** beyond the health-check curl (e.g. uptime monitoring, error tracking).
