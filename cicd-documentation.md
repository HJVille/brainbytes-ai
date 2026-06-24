# BrainBytes CI/CD Documentation

## Overview

BrainBytes uses two GitHub Actions workflow files stored in `.github/workflows/`:

| File | Purpose |
|---|---|
| `main.yml` | Full CI pipeline — lint, security scan, test (Node 18 & 20), build Docker images |
| `deploy.yml` | Deployment pipeline — re-runs tests, then deploys to Railway staging or production |

---

## Workflows

### 1. Main CI Workflow (`main.yml`)

**Triggers:**
- Every push to `main`, `week-5`, `week-6`, or `week-7`
- Every pull request targeting `main`
- Manual trigger via the Actions tab

**Jobs (all run in parallel except `build`):**

| Job | What it does |
|---|---|
| `lint` | Runs ESLint on backend (`.js`) and frontend (`.js`, `.jsx`); uploads reports as artifacts |
| `test-backend` | Runs Jest + Supertest on Node 18 and Node 20 simultaneously via a matrix; uploads coverage |
| `test-frontend` | Runs React Testing Library tests on Node 20; uploads coverage |
| `security` | Runs `npm audit` on backend and frontend; uploads audit JSON as artifacts |
| `build` | Builds backend and frontend Docker images; only runs after all four jobs above pass (`needs: [lint, test-backend, test-frontend, security]`) |

**Pipeline flow:**

```
push / PR
    │
    ├── lint ──────────────────────┐
    ├── test-backend (18 + 20) ────┤──→ build (Docker images)
    ├── test-frontend ─────────────┤
    └── security ─────────────────┘
```

---

### 2. Deploy Workflow (`deploy.yml`)

**Triggers:**
- Push to `main` → deploys to **production** on Railway
- Push to `development` → deploys to **staging** on Railway
- Manual trigger via the Actions tab (choose `staging` or `production`)

**Jobs:**

| Job | What it does |
|---|---|
| `test-backend` | Re-runs Jest tests as a gate before any deployment |
| `test-frontend` | Re-runs RTL tests as a gate before any deployment |
| `deploy-staging` | Runs only on the `development` branch; uses `RAILWAY_TOKEN_STAGING` to deploy both services |
| `deploy-production` | Runs only on the `main` branch; uses `RAILWAY_TOKEN_PRODUCTION` to deploy both services |

**Deployment flow:**

```
push to development              push to main
        │                               │
test-backend + test-frontend    test-backend + test-frontend
        │                               │
deploy-staging (Railway)        deploy-production (Railway)
  ├── railway up brainbytes-ai     ├── railway up brainbytes-ai
  └── railway up glistening-end.  └── railway up glistening-end.
```

Each deploy job writes a summary to the GitHub Actions step summary (environment, branch, commit SHA, timestamp).

---

## Railway Environments

BrainBytes deploys to Railway with two environments:

| Environment | Branch | Services |
|---|---|---|
| Staging | `development` | brainbytes-ai, glistening-endurance |
| Production | `main` | brainbytes-ai, glistening-endurance |

The MongoDB service runs inside Railway's internal network and is not exposed publicly. It is reachable from the backend via the `MONGODB_URL` variable automatically set by Railway.

---

## Repository Secrets

### GitHub Secrets (used by `deploy.yml`)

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
3. Optionally add required reviewers for production

---

## Running Workflows Manually

1. Go to your repository on GitHub
2. Click the **Actions** tab
3. Select **BrainBytes CI/CD** or **BrainBytes Deploy** from the left sidebar
4. Click **Run workflow**
5. Select the branch and (for deploy) choose `staging` or `production`
6. Click **Run workflow** to confirm

---

## Rollback Procedure

If a production deployment causes issues:

1. Go to [railway.app](https://railway.app) → your project
2. Click the affected service (`brainbytes-ai` or `glistening-endurance`)
3. Click the **Deployments** tab
4. Find the last known-good deployment
5. Click the three-dot menu (⋯) → **Rollback to this deployment**

Railway will immediately re-deploy the previous image without a code change.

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
| Lint job fails | Check `eslint-reports` artifact for specific errors |
| Backend tests fail | Run `cd backend && npm test` locally to reproduce |
| Frontend tests fail | Run `cd frontend && npm test` locally to reproduce |
| Security job shows warnings | Review `security-reports` artifact; run `npm audit fix` |
| Build job fails | Run `docker-compose build` locally to reproduce |
| Deploy job fails — token error | Confirm `RAILWAY_TOKEN_STAGING` / `RAILWAY_TOKEN_PRODUCTION` secrets are set correctly |
| Service down after deploy | Check Railway **Logs** tab for startup errors; verify all env vars are set |
| MongoDB not connecting | Check `MONGODB_URL` variable on the backend Railway service |
| AI responses failing | Check `HUGGINGFACE_TOKEN` is valid and not expired |

## Week 7 Changes

- Added `deploy.yml` — Railway deployment pipeline with staging and production environments
- Updated `main.yml` — added `week-7` to trigger branches; restored missing `build` job
- Added `docs/week7-deployment-plan.md` — full deployment architecture, cost analysis, and operational procedures
- Added Trivy container security scan results (`trivy-backend-result.txt`, `trivy-frontend-result.txt`)
- Added Railway secrets (`RAILWAY_TOKEN_STAGING`, `RAILWAY_TOKEN_PRODUCTION`) to GitHub repository
