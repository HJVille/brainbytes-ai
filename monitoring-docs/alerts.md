# Alert Rules

Defined in [`monitoring/alert_rules.yml`](../monitoring/alert_rules.yml), split
into 3 groups: availability, performance, and resources.

## Availability

**BackendDown** — `up{job="brainbytes-backend"} == 0` for 1m, severity critical.
Fires if Prometheus can't scrape the backend at all.
Response: check if the backend container/deployment is up.

**HostUnreachable** — `up{job="node-exporter"} == 0` for 2m, severity critical.
Fires if the host metrics exporter can't be reached.
Response: check if the whole container/VM is down.

## Performance

**HighErrorRate** — `brainbytes:http_error_rate:ratio5m > 0.05` for 5m, severity warning.
More than 5% of requests are failing with a 5xx (server) error.
Response: check backend logs for exceptions.

**HighClientErrorRate** — `brainbytes:http_client_error_rate:ratio5m > 0.2` for 5m, severity warning.
More than 20% of requests are failing with a 4xx (bad request) error. Set
higher than the 5xx threshold because some client errors are normal.
Response: check which route/field is being rejected.

**SlowAIResponses** — `brainbytes:ai_response_time:avg5m > 5` for 5m, severity warning.
Average AI response time over 5 seconds. Chosen because the app already
times the AI call out at 15s, so this should catch it well before that.
Response: check if the Hugging Face API is slow or down.

**NoTrafficReceived** — `sum(rate(brainbytes_http_requests_total[15m])) == 0` for 15m, severity info.
No traffic at all for 15 minutes. Since there are no real users yet this is
usually just normal, not an incident — it's here mainly so a drop to zero
would stand out later if real traffic exists.

## Resources

**HighMemoryUsage** — memory usage over 85% for 10m, severity warning.
Free-tier VMs have limited RAM, so this gives some warning before an
out-of-memory crash.
Possible causes: a memory leak, the traffic simulator's `resource-pressure`
scenario left running, or another process on the host competing for RAM.
Response: check `docker stats` to see which container is using memory,
restart it if it looks like a leak, and confirm it's not just the
simulator still running.

**HighCPUUsage** — CPU usage over 85% for 10m, severity warning.
Same reasoning as memory, for a free-tier/limited CPU host.
Possible causes: a real traffic spike, a stuck/looping process, or the
traffic simulator left running longer than intended.
Response: check `docker compose ps` and `docker stats` to see what's
actually running before assuming it's real load; stop the simulator if
it's the cause, otherwise investigate the process consuming CPU.

## Grouping and routing

Right now alerts only show up in the Prometheus UI (`localhost:9090/alerts`)
— there's no Alertmanager set up to send them to email/Slack. That's a
deliberate scope decision for this week: Alertmanager needs a real
destination to send to, and there isn't one for a project with no real
users yet. If this ever needs real alerting, adding an `alertmanager`
service pointed at something like a Slack webhook would be the next step.
