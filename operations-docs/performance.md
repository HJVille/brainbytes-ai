# Performance Monitoring

This documents performance monitoring and load testing for BrainBytes,
building on the metrics already collected in Weeks 9-10
(`backend/metrics.js`, the Grafana dashboards in `monitoring/grafana/`).
Nothing here duplicates that work -- it adds baselines, a load test, and
optimization notes on top of it.

## Baselines

From running the app locally and load-testing it (see below), "normal"
for BrainBytes looks like:

| Metric | Normal baseline |
|---|---|
| HTTP response time (non-AI routes) | Under 50ms |
| `/api/messages` response time (AI routes) | 70-500ms when the AI call resolves quickly (local knowledge base or a fast fallback); several seconds if a real Hugging Face model call succeeds |
| Error rate | 0% -- BrainBytes has no real users yet, so any sustained 5xx is a real problem, not noise |
| Host CPU | Idles low; rises with active load testing |

These match the "normal ranges" already documented per-metric in
[`monitoring-docs/metrics-catalog.md`](../monitoring-docs/metrics-catalog.md#metric-dictionary-normal-ranges) --
this section is about the load test that produced them, not a second
metric catalog.

**Identifying patterns / trend analysis:** daily/weekly/seasonal patterns
aren't establishable yet -- BrainBytes has no real user traffic, only
synthetic load run in short bursts, so there's no real history to find a
pattern in. **Correlation analysis** already exists, though: the Error
Analysis dashboard's "Error Rate vs Host CPU Usage" panel plots both on
one axis specifically to make this kind of correlation visible (see
`monitoring-docs/dashboard-catalog.md`). Both are noted here as an honest
status, not silently skipped.

## KPIs tracked

| Category | KPI | Where it's measured |
|---|---|---|
| Response time | Average, 95th percentile | `brainbytes_http_request_duration_seconds` (Application Performance dashboard) |
| Response time | 99th percentile | **Not tracked as a panel.** The histogram buckets support it (`histogram_quantile(0.99, ...)`), but no dashboard panel queries it -- only p95 is. A gap, not a silent omission. |
| Response time | Time to First Byte (TTFB) | **Not applicable.** BrainBytes' backend returns a single JSON response per request (no streaming), so TTFB and total response time are the same number here -- there's nothing separate to measure. |
| Throughput | Requests/sec, error rate | `brainbytes_http_requests_total` (System Overview, Error Analysis dashboards) |
| Resources | CPU, memory, disk, network | Node Exporter metrics (Resource Optimization dashboard) |
| App-specific | AI response time, questions per session | `brainbytes_ai_response_time_seconds`, `brainbytes_questions_total` (User Experience dashboard) |
| App-specific | Session duration | **Not applicable**, same reason already documented in `monitoring-docs/dashboard-catalog.md`'s User Experience section: BrainBytes doesn't track a multi-turn session concept yet, only one question at a time. |

## The Performance Monitoring Pyramid, applied to BrainBytes

- **Infrastructure (bottom):** Node Exporter -- host CPU/memory/disk/network.
- **Application (middle):** `brainbytes_http_requests_total`, request duration, error rate by route.
- **User experience (top):** AI response time, questions per session, mobile traffic share -- the closest BrainBytes gets to "how it feels to a student," since there's no real frontend page-load instrumentation yet.

## RED and USE, mapped to the existing dashboards

Rather than building new dashboards for these, both methods are already
covered by Week 10's dashboards:

- **RED** (Rate, Errors, Duration): Application Performance dashboard --
  request rate, error rate by route, average/p95 duration.
- **USE** (Utilization, Saturation, Errors): Resource Optimization
  dashboard -- host CPU/memory/disk utilization, and the state-timeline
  panel as a simple saturation/availability signal (no queue-depth metric
  exists yet, so there's no true "saturation" number beyond that).

## Tools considered and not added

- **Distributed tracing (Jaeger/Zipkin):** not applicable -- BrainBytes is
  one backend service talking to Atlas and Hugging Face directly, not a
  chain of internal services. There's no cross-service request path for
  a trace to follow; the existing histogram metrics already show where
  time within the one request goes (HTTP layer vs. AI call).
- **Log aggregation (Loki):** not added. `docker compose logs` /
  `docker logs` is sufficient at this scale (a handful of containers, no
  real traffic) -- Loki would add another service to run and maintain
  for a benefit that doesn't exist yet.

## SLIs/SLOs for BrainBytes

| SLI | SLO |
|---|---|
| HTTP request success rate | 99% of requests return non-5xx |
| Response time (95th percentile) | Under 3 seconds, including the AI call |
| AI response time | Under 5 seconds average (matches the existing `SlowAIResponses` Prometheus alert and Grafana's AI Response Time warning threshold) |

These aren't measured against real user traffic yet (there isn't any) --
they're the target thresholds the load test below checks against.

## Load testing with k6

[`load-testing/k6-load-test.js`](../load-testing/k6-load-test.js) is a
progressive load test: it creates one student profile, then ramps traffic
through three stages matching the course guide's "Performance Profiles":

1. **Normal** -- 3 virtual users, steady, for 1 minute.
2. **High load** -- ramps to 15 virtual users (an exam-week-style spike).
3. **Stress** -- ramps to 40 virtual users to see where things start to degrade.

Run it with:
```
docker compose up -d backend
docker run --rm -i --network host -e BASE_URL=http://localhost:3000 \
  grafana/k6 run - < load-testing/k6-load-test.js
```
(or `k6 run load-testing/k6-load-test.js` if k6 is installed locally --
using the Docker image avoids installing anything new on the host).

### Actual results (run against the local stack)

```
THRESHOLDS
  http_req_duration
  ✓ 'p(95)<3000' p(95)=120.89ms
  http_req_failed
  ✓ 'rate<0.1' rate=0.00%

TOTAL RESULTS
  checks_succeeded...: 100.00% 2881 out of 2881
  http_req_duration..: avg=99.87ms p(90)=110.97ms p(95)=120.89ms max=489.85ms
  http_req_failed....: 0.00% (0 out of 1441)
  http_reqs..........: 1441 (7.7/s)
  iterations.........: 1440 complete, 0 interrupted
  vus_max............: 40
```

Both SLO thresholds passed, and the app held up through all three stages
without a single failed request.

### Being honest about what this run actually measured

While running this, the backend logged 590 `HuggingFace API error: ...
getaddrinfo ENOTFOUND api-inference.huggingface.co` messages -- the
Hugging Face API was unreachable from this specific dev environment (a
DNS lookup for that one hostname failed, while a control lookup for
`google.com` succeeded from the same container, confirmed with
`docker exec ... node -e "require('dns').lookup(...)"`). Prometheus
still recorded all 1440 questions as `status="success"`, because
`aiService.js` catches that failure internally and returns
`getSubjectFallback()` instead of throwing -- so the app degraded to its
fallback responses immediately (well under the 15s outer timeout in
`server.js`), not by hanging.

That's a genuinely useful result -- it shows the fallback path is fast
and doesn't cascade into timeouts -- but it also means these numbers are
an HTTP-layer + local-fallback benchmark, not a true "AI model included"
benchmark. A meaningful chunk of requests never actually reached Hugging
Face's model. To get real AI-inclusive latency numbers, this same script
should be re-run against a deployment where that API is reachable (e.g.
Railway), and the result compared against this baseline.

## Optimization strategies: applied vs. not applicable

| Strategy from the course guide | Status |
|---|---|
| Caching frequent AI responses | Partially done already -- `aiService.js` has a local knowledge-base lookup (`findInKB`) that's checked before calling Hugging Face at all, for common questions. A separate Redis cache was not added: there's no Redis in this stack, and adding one just to cache a fallback text response isn't justified for a project with no real users yet. |
| Database indexing | Already done in Week 5-7 -- `messageSchema`, `learningMaterialSchema`, and `flashcardSchema` all have compound indexes on `profileId` (see `backend/server.js`). |
| Connection pooling | Handled by Mongoose by default; nothing custom needed. |
| Response compression | Not added. BrainBytes' JSON responses are small (a few KB at most --see `brainbytes_response_size_bytes` in the metric dictionary), so `compression` middleware would add CPU overhead for negligible bandwidth savings at this scale. |
| CDN for static assets | Not applicable -- the frontend is a small Next.js app served directly by Railway, not a large static-asset-heavy site. |
| Auto-scaling | Not applicable -- Railway's free tier runs a single instance per service; there's nothing to auto-scale to. |

## Performance in the Philippine context

Mobile/connectivity-specific performance notes (payload size, retry
handling, adaptive loading) are already covered in
[`monitoring-docs/philippine-context.md`](../monitoring-docs/philippine-context.md)
and tracked live via `brainbytes_mobile_requests_total` -- not repeated
here.
