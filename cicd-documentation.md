# BrainBytes CI/CD Documentation

## Overview

BrainBytes uses two GitHub Actions workflow files stored in `.github/workflows/`:

| File | Purpose |
|---|---|
| `main.yml` | Full CI pipeline — lint, security scan, test, build |
| `deploy.yml` | Deployment pipeline — build images and verify the test environment |

## Workflows

### 1. Main CI Workflow (main.yml)

**Triggers:**
- Every push to main or week-5
- Every pull request targeting main
- Manual trigger via the Actions tab

**Jobs:**
- lint: Runs ESLint and Prettier check on backend and frontend
- security: Runs npm audit and scans for large files and secrets
- test: Validates code on Node 18 and Node 20 simultaneously
- build: Builds both Docker images and verifies docker-compose config

### 2. Deploy Workflow (deploy.yml)

**Triggers:**
- Push to main deploys to test environment
- Push to development deploys to development environment
- Manual trigger via the Actions tab

## Running Workflows Manually

1. Go to your repository on GitHub
2. Click the Actions tab
3. Select the workflow from the left sidebar
4. Click Run workflow button
5. Select the branch and click Run workflow to confirm

## Repository Secrets

| Secret Name | Description |
|---|---|
| HUGGINGFACE_TOKEN | API token from huggingface.co |
| MONGODB_URI | Full MongoDB Atlas connection string |

**How to add secrets:**
1. Go to your repository Settings
2. Click Secrets and variables then Actions
3. Click New repository secret
4. Enter the name and value
5. Click Add secret

## Branch Protection Rules

1. Go to Settings then Branches then Add rule
2. Branch name pattern: main
3. Enable:
   - Require a pull request before merging
   - Require status checks to pass before merging
   - Require branches to be up to date before merging
4. Click Save changes

## Troubleshooting

| Problem | Solution |
|---|---|
| Lint job fails | Check eslint-reports artifact for specific errors |
| Security job shows warnings | Review security-reports artifact, run npm audit fix |
| Build job fails | Run docker-compose build locally to reproduce |
| Deploy health check fails | Check MONGODB_URI secret is correctly set |
| Secrets not found | Confirm secret names match exactly under Settings |
