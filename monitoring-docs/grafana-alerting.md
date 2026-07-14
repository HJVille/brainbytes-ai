# Grafana Alerting Reference

These are Grafana's own alert rules (provisioned from
[`monitoring/grafana/provisioning/alerting/`](../monitoring/grafana/provisioning/alerting/)),
separate from the Prometheus rules in `monitoring/alert_rules.yml` documented
in [alerts.md](alerts.md). Grafana's rules focus on layered
warning/critical thresholds and business-level conditions; the Prometheus
rules stay as they were in Week 9.

## Severity classification

- **critical** -- something is actively broken, needs attention now
- **warning** -- heading toward a problem, worth checking soon
- **info** -- informational only, not an incident (currently just
  `No Active Sessions`)

## Layered alerts (warning + critical pairs)

### Error Rate - Warning / Critical
- **Metric:** `brainbytes:http_error_rate:ratio5m * 100`
- **Warning:** above 2% for 5m. **Critical:** above 5% for 2m.
- **Meaning:** the backend is returning 5xx responses.
- **Possible causes:** unhandled exception, MongoDB connection lost,
  Hugging Face API failure not being caught by the fallback path.
- **Response:** check backend logs for stack traces around the time the
  alert fired.
- **False positive cases:** none expected -- 5xx should never happen during
  normal operation, so even the warning tier is a real signal.

### Host CPU - Warning / Critical
- **Metric:** `100 - (avg(rate(node_cpu_seconds_total{mode="idle"}[1m])) * 100)`
- **Warning:** above 70% for 10m. **Critical:** above 85% for 5m.
- **Meaning:** the host is running hot.
- **Possible causes:** a traffic spike, a stuck/looping process, or the
  traffic simulator left running longer than intended.
- **Response:** check what's actually running (`docker compose ps`,
  `docker stats`) before assuming it's real user load.
- **False positive cases:** briefly running the `high-load` or
  `resource-pressure` simulation scenario will legitimately trip this --
  that's expected, not a bug.

## Business-level alerts

### AI Response Time - Warning / Critical
- **Metric:** average of `brainbytes_ai_response_time_seconds`
- **Warning:** above 3s for 5m. **Critical:** above 6s for 2m.
- **Meaning:** the AI call itself is slow, not just the HTTP layer.
- **Possible causes:** Hugging Face API degraded or rate-limiting; the
  fallback path not being used when it should be.
- **Response:** check whether responses are actually coming from the AI
  model or the local fallback (`aiService.js`) -- if fallback, this alert
  points at Hugging Face, not BrainBytes' own code.
- **Note:** the query is guarded with `and (... > 0)` so it stays quiet
  (NoData) instead of falsely firing when there's been no AI traffic in
  the last 5 minutes. A plain `sum/sum` division would give `0/0 = NaN`
  in that case, and Grafana's threshold check treats NaN as satisfying a
  `>` condition -- found this while testing and added the guard to fix it.

### No Active Sessions
- **Metric:** `brainbytes_active_sessions`
- **Condition:** below 1 for 30m. **Severity:** info.
- **Meaning:** nothing has been actively processing a question for half an
  hour.
- **Response:** none needed -- BrainBytes has no real users yet, so this is
  expected most of the time. It exists so that, once real traffic exists,
  a sudden drop to zero would stand out.
- **False positive cases:** this is expected to be in "Pending" almost all
  the time during development. That's normal, not a bug.

### Elevated Question Failure Rate
- **Metric:** `brainbytes_questions_total{status="error"}` as a % of all
  questions.
- **Condition:** above 10% for 5m. **Severity:** warning.
- **Meaning:** the AI/tutoring logic itself is failing, even if HTTP status
  codes look fine.
- **Why this is separate from the HTTP error rate alert:**
  `backend/server.js` returns HTTP 201 even when the AI call times out --
  the response is just an apologetic fallback message, categorized
  internally as `status: "error"`. The HTTP-level error rate alert would
  never catch this; this one does.
- **Response:** check the AI service's timeout/fallback path
  (`backend/aiService.js`), not the HTTP layer.

## Grouping and routing

All 8 rules live in one of two rule groups (`brainbytes-layered`,
`brainbytes-business`), both in a `BrainBytes` folder. Routing is by the
`severity` label: `critical` gets a 10s group wait and re-notifies hourly,
`warning` waits 30s and re-notifies every 4 hours -- see
[notification-policies.yml](../monitoring/grafana/provisioning/alerting/notification-policies.yml).

Same as the Prometheus side (see [alerts.md](alerts.md)): there's no real
Slack/email wired up, since there's no on-call and no real users yet. The
webhook contact point points at `localhost:8080/alert`, which isn't running
anything -- alerts are visible in Grafana's Alerting page regardless of
whether the notification actually delivers anywhere.
