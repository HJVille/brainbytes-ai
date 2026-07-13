# Monitoring Architecture

## Components

| Component | What it does |
|---|---|
| Prometheus | Scrapes metrics, stores them, evaluates alert/recording rules, has a basic UI on port 9090 |
| BrainBytes backend | Exposes app metrics at `/metrics` using `prom-client` |
| Node Exporter | Exposes host metrics (CPU, memory, disk) on port 9100 |
| cAdvisor | Exposes per-container metrics (CPU/memory per container) on port 8080 |

No Grafana or Alertmanager yet — Grafana is next week's topic, and
Alertmanager isn't set up since there's nowhere for it to send alerts to
(no Slack/email configured for a solo project with no real users). Alerts
are still visible in the Prometheus UI's Alerts tab.

## Data flow

![BrainBytes monitoring architecture diagram](architecture.png)

Prometheus **pulls** metrics from each target on a schedule (that's the
"pull" model from the reading) instead of the app pushing data anywhere.
The backend just updates counters/gauges/histograms in memory
(`backend/metrics.js`) and Prometheus grabs them on its own schedule.

## Where this runs

BrainBytes deploys to Railway, but Railway doesn't give access to the host
or Docker socket, which Node Exporter and cAdvisor both need. So this
monitoring stack runs with Docker Compose, the same way it's used locally
and in CI — not as extra Railway services. This matches what the course
material itself recommends (Docker Compose for this activity).
