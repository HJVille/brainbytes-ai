# Technical Documentation Inventory

Every doc in the repo, what it's for, and its actual status -- not
rounded up to "complete" where it isn't.

## Root-level

| Document | Purpose | Status |
|---|---|---|
| `README.md` | Setup, running the app, team roster, week-by-week changelog | Complete |
| `cicd-documentation.md` | CI/CD pipeline, environments, secrets, rollback, known limitations | Complete |
| `environment-setup.md` | Local dev environment setup | Complete |
| `testing-documentation.md` | Test suite overview | Complete |
| `task-distribution.md` | Team task/role breakdown | Complete |
| `week4-testing-report.md` | Week 4 testing report | Complete (historical -- not updated for later weeks) |
| `docs/week7-deployment-plan.md` | Week 7 deployment planning notes | Complete (historical) |

## `monitoring-docs/` (Weeks 9-10)

| Document | Purpose | Status |
|---|---|---|
| `architecture.md` | Monitoring stack architecture, data flow, retention, security, cAdvisor limitation | Complete |
| `metrics-catalog.md` | All custom metrics + metric dictionary (normal ranges, unusual values) | Complete |
| `alerts.md` | Prometheus alert rules | Complete |
| `grafana-alerting.md` | Grafana alert rules, severity classification | Complete |
| `dashboard-catalog.md` | All 5 dashboards, purpose, audience, screenshots | Complete |
| `query-reference.md` | Useful PromQL queries | Complete |
| `simulation.md` | Traffic simulator scenarios and usage | Complete |
| `philippine-context.md` | Mobile/connectivity-specific monitoring notes | Complete |
| `demo-plan.md` | Monitoring-specific demo flow (dashboards + alerting) | Complete |

## `operations-docs/` (Week 11, new)

| Document | Purpose | Status |
|---|---|---|
| `performance.md` | Baselines, KPIs, SLOs, k6 load test results and findings | Complete |
| `troubleshooting.md` | Troubleshooting process, tools, two real worked incidents | Complete |
| `resource-management.md` | Free-tier limits, enforced container limits, DB cleanup script | Complete |

## `terminal-assessment/` (Week 11 draft, this folder)

| Document | Purpose | Status |
|---|---|---|
| `system-architecture.md` | Consolidated architecture overview for the draft | Complete, but see note below on the diagram |
| `devops-implementation-summary.md` | Summary of containerization, CI/CD, deployment, ops | Complete |
| `documentation-inventory.md` | This file | Complete |
| `presentation-outline.md` | Week 12 presentation structure and timing | Complete as an outline; not yet rehearsed |
| `demo-plan.md` | Full Terminal Assessment demo flow (app + CI/CD + monitoring + incident) | Complete as a plan; not yet rehearsed end-to-end |

## Known gaps / planned before Week 12

- **No single, current, whole-system architecture diagram.** Two partial
  diagrams exist (`architecture.png`, stale on backend port and AI
  description; `monitoring-docs/architecture.png`, monitoring-layer
  only). A consolidated diagram is planned, not done -- see
  `system-architecture.md`.
- **Two test profiles left in the real MongoDB Atlas database** from
  this week's k6 load test and incident simulation (`Load Test Student`,
  `Incident Test Recovery`). Not deleted yet -- deleting real database
  rows wasn't done without a specific decision to do so; either delete
  manually or run `backend/scripts/cleanup.js --confirm` before Week 12.
- **HTTP error status codes don't distinguish client errors from
  server/dependency errors** -- every route's `catch` block in
  `backend/server.js` returns 400 regardless of the actual failure type
  (found for real during the Week 11 incident simulation, see
  `operations-docs/troubleshooting.md`). Documented, not fixed -- it's an
  application-code change wider than this week's operations scope.
- **The `/api/health` healthcheck doesn't reflect real DB health** --
  Docker reports the container "healthy" even when MongoDB is
  unreachable, since the route always returns HTTP 200 (see the worked
  incident in `operations-docs/troubleshooting.md`). Documented as a
  follow-up, not changed, since it affects the existing CI/CD deploy
  gate and deserves its own deliberate decision.
- **Presentation and demo plan are written but not yet rehearsed** as a
  timed run-through -- that's explicitly a Week 12 task per the course
  guide, not this draft.
