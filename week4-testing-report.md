# Week 4 Testing Report

## Overview

This report summarizes the Week 4 end-to-end container testing performed for the BrainBytes AI Tutor Milestone 1 submission. The tests covered Docker image builds, container health, API functionality, database persistence, frontend access, resource usage, Dockerfile linting, image validation, and security scanning.

## Test Results

| Test Area | Command / Method | Result |
|---|---|---|
| Container build testing | `docker-compose up -d --build --remove-orphans` | Passed |
| Container health testing | `docker-compose ps` | Passed; frontend and backend containers showed healthy status |
| Backend health endpoint | Browser check at `http://localhost:3000/api/health` | Passed; API returned `status: ok` and `database: connected` |
| Frontend access testing | Browser check at `http://localhost:8080` | Passed; BrainBytes frontend loaded successfully |
| API and functional testing | `docker-compose exec backend node tests/chat.test.js` | Passed |
| Resource usage testing | `docker stats --no-stream` | Passed; containers stayed within configured memory limits |
| Dockerfile linting | Hadolint on frontend and backend Dockerfiles | Passed; no lint issues reported |
| Security scanning | Trivy scan on frontend and backend images | Completed; vulnerabilities were detected and documented |
| Image contents validation | `docker run` file and Node.js checks | Passed |
| Database persistence testing | API test before and after container restart | Passed |
| Automated composition testing | `./test-composition.sh` | Script added to verify container startup, health, communication, and backend API tests |

## Evidence Files

The full Trivy scan logs are included in the repository:

- `trivy-frontend-result.txt`
- `trivy-backend-result.txt`

The automated composition test script is also included:

- `test-composition.sh`

The Milestone 1 documentation PDF includes screenshots for the build, container health, API tests, health endpoint, frontend access, resource usage, Hadolint checks, Trivy summaries, image validation, and persistence-after-restart test.

## Key Findings

- The frontend and backend images built successfully.
- Docker Compose started the application stack successfully.
- Both frontend and backend containers reported healthy status.
- The backend connected successfully to MongoDB Atlas.
- The composition test script verifies backend health, frontend-to-backend communication, frontend service readiness, and backend API persistence tests.
- The backend API test passed before and after restarting the containers.
- MongoDB Atlas preserved application data across container restarts.
- Hadolint did not report Dockerfile lint issues.
- Trivy detected vulnerabilities in the base image packages and Node.js dependencies.

## Fixes and Improvements Made

- Removed the orphan local MongoDB container from the active Compose stack by using `--remove-orphans`.
- Verified that the active project uses MongoDB Atlas for persistence instead of a local MongoDB container.
- Documented Trivy findings for future dependency and base image updates.
- Added Week 4 testing evidence and results to the Milestone 1 documentation.

## Planned Remediation

The main improvement area found during testing is container image security. Future updates should include:

- Upgrade the Node.js base image from `node:14-alpine` to a newer supported LTS image.
- Update outdated npm dependencies to reduce Node.js package vulnerabilities.
- Re-run Trivy after dependency and base image updates.
- Add automated testing and security scanning to the future CI/CD workflow.

## Team Discussion

The Week 4 testing outcomes were reviewed for the Milestone 1 finalization. No severe runtime issues were found. The main follow-up item is security remediation for vulnerabilities reported by Trivy, which will be addressed in a future improvement cycle.
