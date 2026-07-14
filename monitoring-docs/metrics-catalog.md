# Metrics Catalog

All custom metrics are defined in [`backend/metrics.js`](../backend/metrics.js)
and used in [`backend/server.js`](../backend/server.js). Names follow the
`brainbytes_` prefix convention from the course material.

## Application metrics (HTTP)

| Metric | Type | Labels | Description |
|---|---|---|---|
| `brainbytes_http_requests_total` | Counter | method, route, status | Total HTTP requests |
| `brainbytes_http_request_duration_seconds` | Histogram | method, route, status | How long requests take |
| `brainbytes_response_size_bytes` | Histogram | route | Size of the response body |

Example: `sum(rate(brainbytes_http_requests_total[5m]))`

## Business metrics (tutoring)

| Metric | Type | Labels | Description |
|---|---|---|---|
| `brainbytes_active_sessions` | Gauge | — | Questions currently being processed (request received, AI hasn't answered yet) |
| `brainbytes_ai_response_time_seconds` | Histogram | subject | How long the AI takes to respond |
| `brainbytes_tutoring_sessions_total` | Counter | subject | Incremented once per question, per subject |
| `brainbytes_questions_total` | Counter | subject, status | Same as above but split by success/error |

Example: `sum by (subject) (brainbytes_tutoring_sessions_total)`

Note: BrainBytes doesn't have a real "session" concept (login/logout) yet,
so "session" here just means one question being asked, matching the
example query from the course guide.

## Filipino-context metrics

| Metric | Type | Labels | Description |
|---|---|---|---|
| `brainbytes_mobile_requests_total` | Counter | platform | Requests coming from a mobile User-Agent |
| `brainbytes_connection_drops_total` | Counter | reason | Requests where the client disconnected early |

See [philippine-context.md](philippine-context.md) for why these exist.

## Recording rules

Defined in [`monitoring/recording_rules.yml`](../monitoring/recording_rules.yml):

| Rule | What it computes |
|---|---|
| `brainbytes:http_error_rate:ratio5m` | % of requests that are 5xx |
| `brainbytes:http_client_error_rate:ratio5m` | % of requests that are 4xx |
| `brainbytes:http_request_duration:avg5m` | Average HTTP response time |
| `brainbytes:ai_response_time:avg5m` | Average AI response time |
| `instance:node_memory_utilization:ratio` | Host memory usage |

## System metrics (from Node Exporter / cAdvisor)

These aren't custom, they come from the exporters, but they're used a lot
in the queries and alerts:

- `node_cpu_seconds_total` — host CPU time
- `node_memory_MemAvailable_bytes` / `node_memory_MemTotal_bytes` — host memory
- `container_cpu_usage_seconds_total` / `container_memory_usage_bytes` — per-container usage, though see the note below

Note: on this project's local Docker Desktop setup, cAdvisor can't resolve
individual container names or IDs (a containerd-snapshotter compatibility
gap — see [architecture.md](architecture.md)), so these two only work as
host-wide totals here, not a real per-container breakdown. Likely fine on
a standard Linux VM.

## Metric Dictionary (normal ranges)

For each custom metric: what's normal, and what an unusual value means.

| Metric | Normal range | Unusual value indicates |
|---|---|---|
| `brainbytes_http_requests_total` | Grows steadily whenever there's traffic | Flat for a long stretch during expected activity → app may be unreachable |
| `brainbytes_http_request_duration_seconds` | Well under 1s for most routes | Consistently multi-second → backend or DB slowness |
| `brainbytes_response_size_bytes` | A few hundred bytes to low KB for JSON responses | Sudden jump into the 100KB+ bucket → a route started returning unpaginated/bloated data |
| `brainbytes_active_sessions` | 0 most of the time (no continuous real users), briefly 1+ during a request | Stuck above 0 for a long time → a request never completed (hung AI call) |
| `brainbytes_ai_response_time_seconds` | Under 1s typically (fallback path) up to a few seconds for a real model call | Above 3-6s sustained → Hugging Face API degraded, matches the Grafana AI Response Time alerts |
| `brainbytes_tutoring_sessions_total` / `brainbytes_questions_total` | Increases in step with traffic | Flat while `http_requests_total` grows → something's wrong in the metrics wiring inside `server.js`, not the app itself |
| `brainbytes_mobile_requests_total` | Roughly matches whatever share of traffic is simulated as mobile | N/A — descriptive, not typically alerted on |
| `brainbytes_connection_drops_total` | Close to 0 | Climbing → clients disconnecting before a response, possibly a slow endpoint or unstable network |
