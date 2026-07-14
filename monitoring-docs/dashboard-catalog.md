# Dashboard Catalog

All 5 dashboards are provisioned automatically from
[`monitoring/grafana/dashboards/`](../monitoring/grafana/dashboards/) -- the
JSON files there are the same "JSON exports" required for submission, since
Grafana loads dashboards directly from them rather than a manual
export-after-building step.

## BrainBytes - System Overview

**Purpose:** high-level "is everything OK" view.
**Audience:** anyone checking overall health first.
**Key panels:** services up/down, current error rate, disk/CPU/memory
gauges, request rate, success rate, network traffic.
**Screenshot:** `screenshots/grafana-system-overview.png`

## BrainBytes - Application Performance

**Purpose:** request-level detail -- rates, latency, errors by route/method.
**Audience:** whoever's debugging a specific endpoint.
**Key panels:** request rate, requests by method/route, average and 95th
percentile response time, response time heatmap, 4xx vs 5xx, AI model
response time.
**Variables:** `$route` (filter to one or more routes).
**Screenshot:** `screenshots/grafana-app-performance.png`

## BrainBytes - User Experience

**Purpose:** tutoring-specific metrics -- sessions, AI speed, mobile share.
**Audience:** anyone checking how the tutoring flow itself is doing, not
just raw HTTP stats.
**Key panels:** active sessions, questions per session, mobile traffic
share, AI response time, sessions by subject, error experience rate.
**Note:** session duration, new-vs-returning, feature usage, and page load
time from the course guide's suggested layout are left out on purpose --
BrainBytes doesn't track user identity across visits or frontend load
timing, so those panels would just show flat/fake numbers.
**Screenshot:** `screenshots/grafana-user-experience.png`

## BrainBytes - Error Analysis

**Purpose:** where errors come from and whether they line up with load.
**Audience:** debugging an elevated error rate.
**Key panels:** current 4xx/5xx rate (multi-threshold stat panels), 24h
error trend, errors by status code, error counts by route+status (table),
response-time heatmap for failed requests, error rate vs host CPU
(correlation check).
**Note:** Prometheus stores metrics, not log lines, so "recent errors" here
means aggregated counts by route/status, not literal per-request error
messages. Actual error text lives in the backend's console/Railway logs.
**Screenshot:** `screenshots/grafana-error-analysis.png`

## BrainBytes - Resource Optimization

**Purpose:** resource usage vs. traffic volume, and free-tier headroom.
**Audience:** checking whether the app is close to outgrowing free-tier
limits.
**Key panels:** host CPU vs request rate (side by side for comparison),
host CPU/memory/disk bar gauge against thresholds, resource efficiency
(requests per CPU%), service up/down state timeline.
**Variables:** `$service`, `$instance`.
**Annotations:** built-in deployment annotation layer enabled.
**Note:** this dashboard originally also had per-container CPU/memory
panels, but cAdvisor can't resolve individual containers on this Docker
Desktop setup (see [architecture.md](architecture.md) for why) -- host-level
totals are used instead, which is also the more relevant number for a
free-tier VM anyway, since the limit that actually matters is host-wide.
**Screenshot:** `screenshots/grafana-resource-optimization.png`
