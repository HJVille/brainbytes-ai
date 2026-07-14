# DevOps Implementation Summary

Draft for the Week 11 Terminal Assessment submission. This is a summary
with links to the real detail, not a rewrite of it -- each section below
is deliberately short.

## Containerization

Every service (frontend, backend, Prometheus, Grafana, Node Exporter,
cAdvisor) runs in Docker via one `docker-compose.yml`, each with its own
CPU/memory limit sized to its actual footprint -- see
[`operations-docs/resource-management.md`](../operations-docs/resource-management.md)
for the real numbers and why the plain `cpus`/`mem_limit` shorthand is
used instead of a Swarm-only `deploy:` block.

## CI/CD pipeline

GitHub Actions: lint/test → security scan (Trivy) → build/push images to
GHCR → deploy to Railway (staging on `development`, production on
`main`), gated behind an automated health check, followed by post-deploy
smoke tests. Full detail, including known limitations (Railway builds
from source and doesn't consume the GHCR images; rollback is manual by
design) is in [`cicd-documentation.md`](../cicd-documentation.md).

## Cloud deployment

Railway (frontend + backend, free tier) + MongoDB Atlas (database, free
M0 tier). See
[`system-architecture.md`](system-architecture.md) for how they connect.

## Monitoring and operations (Weeks 9-11)

- **Metrics:** 9 custom Prometheus metrics via `prom-client`
  (`backend/metrics.js`) -- catalogued in
  [`monitoring-docs/metrics-catalog.md`](../monitoring-docs/metrics-catalog.md).
- **Dashboards:** 5 Grafana dashboards (system overview, app performance,
  user experience, error analysis, resource optimization), with
  templating, annotations, and advanced panel types -- catalogued in
  [`monitoring-docs/dashboard-catalog.md`](../monitoring-docs/dashboard-catalog.md).
- **Alerting:** 8 Prometheus alert rules + 8 Grafana alert rules (layered
  warning/critical pairs and business-level alerts) -- documented in
  [`monitoring-docs/alerts.md`](../monitoring-docs/alerts.md) and
  [`monitoring-docs/grafana-alerting.md`](../monitoring-docs/grafana-alerting.md).
- **Performance testing:** a progressive k6 load test (normal → high
  load → stress) -- see
  [`operations-docs/performance.md`](../operations-docs/performance.md)
  for real results and an honest note on what the test did and didn't
  actually exercise (a Hugging Face DNS outage in this dev environment
  meant most AI calls hit the fallback path, not the real model).
- **Troubleshooting:** a documented process plus two real incidents
  (one deliberately triggered, one found by accident while load
  testing) -- see
  [`operations-docs/troubleshooting.md`](../operations-docs/troubleshooting.md).
- **Resource management:** enforced container limits (confirmed live via
  `docker stats`, not just configured on paper) and a dry-run-safe
  database cleanup script that found 566 real orphaned message
  documents in Atlas -- see
  [`operations-docs/resource-management.md`](../operations-docs/resource-management.md).

## What's still manual, by design

- **Rollback** is a manual Railway dashboard step, not automated --
  the Railway CLI has no "redeploy an arbitrary older deployment"
  command (`cicd-documentation.md`).
- **Alert delivery** (Slack/email) isn't wired up -- there's no
  on-call and no real users yet, so alerts stay visible-only in
  Prometheus/Grafana's own UIs (`monitoring-docs/alerts.md`).
- **Database cleanup** requires a human running `--confirm` -- it's not
  scheduled, since deleting real rows automatically without a person
  checking the counts first was judged too risky for a free-tier
  database with no backup strategy yet.
