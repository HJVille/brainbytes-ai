# Monitoring Demo Plan

A ~13-14 minute walkthrough of the Grafana + Prometheus setup, using the
same traffic simulator from Week 9 (`monitoring/simulate-traffic.js`) as the
demo data generator -- see [simulation.md](simulation.md) for the 4
scenarios and how to run them. No separate demo script was built since that
one already covers normal/high-load/error(4xx)/resource-pressure request
patterns. It does *not* cover every alert condition -- see the table
further down for exactly which alerts it can and can't actually trigger
and resolve live.

## Flow

**1. Intro (1 min)**
What BrainBytes is, and that it has no real users yet so everything shown
is simulated traffic against the real app.

**2. System Overview dashboard (2 min)**
Open `BrainBytes - System Overview`. Point out all 4 services showing UP,
current error rate, and host CPU/memory. Run:
```
node monitoring/simulate-traffic.js normal
```
and watch Request Rate and Success Rate update live (dashboards auto-refresh
every 30s).

**3. Application Performance dashboard (2 min)**
Show request breakdown by method/route, average and 95th percentile
response time. Use the `$route` dropdown variable to filter to a single
route.

**4. Error Analysis dashboard (2-3 min)**
Run:
```
node monitoring/simulate-traffic.js error-spike
```
Point out the 4xx rate climbing (not 5xx -- see
[simulation.md](simulation.md) for why) and the error/status-code
breakdown updating.

**5. Resource Optimization + User Experience dashboards (2 min)**
Show the host resource bar gauge, the `$instance`/`$service` variables, and
the AI response time / sessions-by-subject panels.

**6. Alerting: triggering and resolving (3-4 min)**
Open Grafana's Alerting page. Show the 8 rules (4 layered warning/critical
pairs, 4 business-level) and explain that `No Active Sessions` is expected
to be in a "Pending" state most of the time since there's no continuous
real traffic -- that's documented as informational, not a bug, in
[grafana-alerting.md](grafana-alerting.md).

Host CPU is the only rule realistic to force live (see the table below), so
that's the one to actually demo triggering *and* resolving:
```
for i in 1 2 3 4 5; do node monitoring/simulate-traffic.js resource-pressure; sleep 30; done
```
Watch the Host CPU Warning rule move Normal -> Pending -> Firing on the
Alerting page as load builds. Then stop the loop and let it sit for a few
minutes -- once CPU drops back under the 70% threshold for the evaluation
window, the rule flips back to Normal by itself. That Firing -> Normal
transition is the "resolving" half; there's nothing to manually clear,
since these are threshold rules, not incidents you acknowledge and close.
If the laptop doesn't get hot enough to cross 70%, say so and fall back to
explaining the threshold and what would cause it to fire/resolve instead.

**7. Wrap-up (1 min)**
Recap what's covered (system health, app performance, errors, resources,
user experience) and what isn't (real alert delivery -- no Slack/email
configured, same reasoning as Week 9's Prometheus alerts).

## Which alerts the generator can actually trigger and resolve live

Being honest about this rather than implying you can just "run it longer"
and get any alert to fire: most of these 8 rules **can't** actually be
forced by the traffic generator, because they depend on something other
than request volume/shape. Resolving isn't a separate action from
triggering -- once a rule's condition stops being true (load drops, error
rate drops, etc.) for its evaluation window, Grafana flips it back to
Normal on its own.

| Alert | Can the generator trigger + resolve it? | Why |
|---|---|---|
| Host CPU Warning/Critical | Maybe, with effort | `resource-pressure` looped for several minutes adds real load, but typical dev hardware may not cross 70-85% -- see [simulation.md](simulation.md). Stopping the loop and waiting lets it resolve on its own. |
| Error Rate Warning/Critical (5xx) | No | `error-spike` only produces 4xx (input validation rejects empty text) -- there's no request shape that forces a real backend exception |
| AI Response Time Warning/Critical | No | Depends on actual Hugging Face API latency, not on how many requests are sent |
| Elevated Question Failure Rate | No | Only increments when the AI call genuinely times out/fails internally -- same reason as above |
| No Active Sessions | N/A | Fires from the *absence* of traffic -- it's already true by default, nothing to trigger |

For the demo, that means: don't promise a live alert firing for every rule.
Show the Alerting page in its normal quiet state, explain the threshold and
what would cause each one to fire and resolve, and for the one that's
actually feasible (Host CPU), run:
```
for i in 1 2 3 4 5; do node monitoring/simulate-traffic.js resource-pressure; sleep 30; done
```
then stop and wait, knowing it's not guaranteed to actually cross the
threshold on a laptop.
