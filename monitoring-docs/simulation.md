# Traffic Simulation

Since BrainBytes has no real users yet, [`monitoring/simulate-traffic.js`](../monitoring/simulate-traffic.js)
sends fake questions to the backend so the metrics have something to show.
It makes up a random profile ID for each run (the backend only checks that
it's a valid MongoDB ID format, not that the profile actually exists).

## Running it

```bash
cd monitoring
npm install
node simulate-traffic.js <scenario>
```

Defaults to `normal` if no scenario is given. Set `BRAINBYTES_URL` if the
backend isn't on `localhost:3000`.

## Scenarios

| Scenario | What it does | What to expect |
|---|---|---|
| `normal` | 30 requests, slow and steady | Steady request rate, ~0% errors |
| `high-load` | 150 requests, high concurrency | Sudden spike in request rate and active sessions |
| `error-spike` | 40 requests, 40% sent with empty text | Client error rate (4xx) goes up — not the 5xx error rate |
| `resource-pressure` | 60 requests, long messages, sustained concurrency | Response size histogram shifts higher, some CPU/memory load |

Run each one and check the matching query from
[query-reference.md](query-reference.md) in the Prometheus UI to see the
effect.
