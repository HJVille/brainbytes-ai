# Monitoring Architecture

## Components

| Component | What it does |
|---|---|
| Prometheus | Scrapes metrics, stores them, evaluates alert/recording rules, has a basic UI on port 9090 |
| Grafana | Visualizes the metrics Prometheus collected, as dashboards; has its own alerting on port 3001 |
| BrainBytes backend | Exposes app metrics at `/metrics` using `prom-client` |
| Node Exporter | Exposes host metrics (CPU, memory, disk) on port 9100 |
| cAdvisor | Exposes per-container metrics (CPU/memory per container) on port 8080 |

Alertmanager still isn't set up (Prometheus's alerts stay visible-only in
its UI, same as Week 9). Grafana has its own separate alerting system,
documented in [grafana-alerting.md](grafana-alerting.md) -- it does have a
contact point configured, but it's a webhook pointed at
`localhost:8080/alert`, which isn't running anything (no real Slack/email
for a solo project with no real users).

## Data flow

![BrainBytes monitoring architecture diagram](architecture.png)

Prometheus **pulls** metrics from each target on a schedule (the "pull"
model from the reading) instead of the app pushing data anywhere. The
backend just updates counters/gauges/histograms in memory
(`backend/metrics.js`) and Prometheus grabs them on its own schedule.

## Grafana integration

The diagram above is from Week 9 and only shows the collection layer
(Prometheus + exporters). Grafana sits on top of that as a client -- it
doesn't scrape anything itself, it just queries Prometheus the same way
you'd type a query into the Prometheus UI:

```
Grafana --(PromQL query over HTTP)--> Prometheus
```

The data source and all 5 dashboards are set up as config files under
`monitoring/grafana/` (not clicked together manually in the UI), so
Grafana loads them automatically on startup.

## Retention and performance

- Prometheus keeps 15 days of data (same as Week 9).
- Grafana stores its dashboards, data source config, and alert state in
  the `grafana_data` Docker volume -- not time-series data, so no
  retention policy needed for it.
- Dashboards refresh every 30s, matching Prometheus's scrape interval.

## Security

- Grafana's admin password comes from `.env`
  (`GF_SECURITY_ADMIN_PASSWORD=${GRAFANA_ADMIN_PASSWORD}`), same pattern
  as the backend's other secrets, not hardcoded.
- `GF_USERS_ALLOW_SIGN_UP=false` -- no public self-registration.
- Grafana is only reachable at `localhost:3001` locally, no public
  exposure or HTTPS set up, since there's no real traffic yet.

## Known limitation: cAdvisor and Docker Desktop

cAdvisor can't tell individual containers apart on this Docker Desktop
setup -- it can only report host-wide totals, not a per-container
breakdown. This is because Docker Desktop here uses a newer
containerd-based storage driver, and cAdvisor expects the older overlay2
layout to identify which container owns which cgroup. The Grafana
dashboards were adjusted to use host-level metrics instead where this
mattered (see [dashboard-catalog.md](dashboard-catalog.md)). This would
likely work fine on a regular Linux VM using the standard overlay2 driver.

## Where this runs

BrainBytes deploys to Railway, but Railway doesn't give access to the host
or Docker socket, which Node Exporter and cAdvisor both need. So this
monitoring stack runs with Docker Compose, same as locally and in CI --
not as extra Railway services, matching what the course material
recommends.
