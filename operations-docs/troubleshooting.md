# Troubleshooting Guide

A structured process for diagnosing issues in BrainBytes, plus five real
incidents triggered and resolved while writing this guide (not
hypotheticals -- actual commands, actual output).

## The troubleshooting mindset

Underneath the numbered process below, the mindset is: observe facts
before guessing (objective observation), come up with possible
explanations from evidence rather than the first idea that comes to mind
(hypothesis formation), check each one deliberately (testing), fix and
confirm it actually worked (resolution), and write down what happened
(documentation). The 6-step process below is that mindset applied
step-by-step.

## The troubleshooting process

1. **Identify and isolate** -- what are the symptoms, when did they start, what's affected, can it be reproduced?
2. **Gather information** -- check the Grafana dashboards, `docker compose logs`, and anything recently changed.
3. **Form hypotheses** -- list a few possible causes, most likely first.
4. **Test hypotheses** -- check one at a time with a targeted command, not a guess.
5. **Implement a fix** -- apply it, then verify the symptom is actually gone.
6. **Document** -- record what happened here or in an incident write-up.

## Essential tools for this stack

| Tool | Example |
|---|---|
| Container logs | `docker compose logs --tail=20 backend` |
| Container health/state | `docker compose ps`, `docker inspect brainbytes-ai-backend-1` |
| Shell into a container | `docker exec -it brainbytes-ai-backend-1 sh` |
| Health endpoint | `curl -s http://localhost:3000/api/health` |
| DNS check from inside a container | `docker exec brainbytes-ai-backend-1 node -e "require('dns').lookup('HOST', (e,a)=>console.log(e||a))"` |
| Prometheus ad-hoc query | `curl -s 'http://localhost:9090/api/v1/query' --data-urlencode 'query=up'` |
| Process/resource usage | `docker stats --no-stream` -- the container equivalent of `top`/`free`, since containers don't have their own separate `ps`/`top` worth checking inside them here (one Node process each) |
| Database queries | The course guide's example (`docker exec -it mongodb mongo ... --eval "db.stats()"`) assumes a local Mongo container, which this project doesn't run -- MongoDB Atlas is cloud-hosted. The equivalent here is connecting directly with `mongosh "$MONGODB_URI" --eval "db.stats()"` from a machine with network access to Atlas. |
| Network diagnostics | `curl -v` covers what's needed here (see worked incidents below). `ping`/`telnet`/`tcpdump`/Wireshark aren't used -- there's no internal service-to-service network path complex enough to need packet-level inspection; the only outbound calls are to MongoDB Atlas and Hugging Face, both over plain HTTPS/DNS, which `curl -v` and the DNS check above already cover. |

## Worked incident #1: bad MongoDB connection string (real, reproduced)

This is exactly the "Container Failing to Start... invalid database
connection string" scenario from the course guide, run for real against
this repo's actual `docker-compose.yml` and `.env`.

**1. Identify/isolate.** `MONGODB_URI` in `.env` was replaced with an
invalid Atlas connection string, then `docker compose up -d
--force-recreate backend` was run to pick it up.

**2. Gather information.**
```
$ docker compose ps backend
NAME                      STATUS
brainbytes-ai-backend-1   Up 5 seconds (healthy)
```
Docker reports the container as **healthy** -- this is the first real
finding: the Docker healthcheck only pings `GET /api/health`, and that
route always returns HTTP 200 regardless of database state (it just
reports the DB status *inside* the JSON body). So a healthy container
does not mean a healthy app.

```
$ docker compose logs --tail=20 backend
backend-1  | Hugging Face AI service initialized
backend-1  | Server running on port 3000
backend-1  | Failed to connect to MongoDB Atlas: Error: querySrv ENOTFOUND _mongodb._tcp.invalid-cluster.mongodb.net
```
```
$ curl -s http://localhost:3000/api/health
{"status":"ok","database":"connecting","timestamp":"2026-07-14T10:38:42.292Z"}
```
`database: "connecting"` never becomes `"connected"` -- that's the real
signal, not the container's health status.

**3. Hypothesis.** Invalid/unreachable connection string (confirmed
directly by the `querySrv ENOTFOUND` DNS error in the logs -- no need to
guess further).

**4. Test.** Confirmed the app is actually broken for real requests, not
just slow to connect:
```
$ curl -s -w "\nHTTP_STATUS:%{http_code}\n" -X POST http://localhost:3000/api/profiles \
  -H "Content-Type: application/json" -d '{"name":"Incident Test","email":"incident-test@example.com"}'
{"error":"Operation `userprofiles.insertOne()` buffering timed out after 10000ms"}
HTTP_STATUS:400
```
Second finding: this is a database/dependency failure, not a bad request
from the client, but the route's `catch` block returns it as **HTTP
400** (see `backend/server.js`, every route's error handler returns 400
regardless of error type). A monitoring dashboard filtering on 5xx to
catch backend problems would miss this entirely. Recorded as a follow-up
below, not fixed here -- it's a behavior change across every route in
`server.js`, wider than this week's operations scope, and would need its
own test coverage.

**5. Implement fix.** Restored the correct `MONGODB_URI` and recreated
the container:
```
$ docker compose up -d --force-recreate backend
$ docker compose logs --tail=5 backend
backend-1  | Connected to MongoDB Atlas
$ curl -s http://localhost:3000/api/health
{"status":"ok","database":"connected","timestamp":"2026-07-14T10:39:10.343Z"}
$ curl -s -w "\nHTTP_STATUS:%{http_code}\n" -X POST http://localhost:3000/api/profiles \
  -H "Content-Type: application/json" -d '{"name":"Incident Test Recovery","email":"incident-recovery-test@example.com"}'
{"name":"Incident Test Recovery", ..., "_id":"6a5611ce..."}
HTTP_STATUS:201
```
Confirmed recovered: profile creation succeeds again.

**6. Document / post-incident review.**
- *What happened:* invalid DB connection string, app up but non-functional.
- *Why:* simulated here by editing `.env`; in reality this would be a
  typo'd Atlas password/host, an expired Atlas IP allowlist entry, or a
  changed cluster name.
- *How detected:* not by the Docker healthcheck -- only by checking
  `/api/health`'s response body or by a real request failing.
- *How fixed:* corrected the connection string, recreated the container.
- *Prevent next time:* the healthcheck used to only prove the Node
  process was up, not that its dependencies were. **Fixed:** `/api/health`
  now returns HTTP 503 (`status: "degraded"`) whenever
  `mongoose.connection.readyState !== 1`, instead of always returning 200.
  This makes Docker's own `wget`-based healthcheck (which only checks the
  HTTP status code, not the response body) correctly report the backend
  container as unhealthy when the database is unreachable, and makes the
  CI/CD deploy gate in `cicd-documentation.md` fail fast on a DB
  connection issue instead of passing on `status: "ok"` regardless of
  database state.

## Worked incident #2: AI dependency unreachable (found while load testing, not staged)

While running the k6 load test for
[`operations-docs/performance.md`](performance.md), the backend logged
590 `HuggingFace API error: ... getaddrinfo ENOTFOUND
api-inference.huggingface.co` errors -- Hugging Face's API was
unreachable from this dev environment specifically (confirmed with a DNS
lookup from inside the container -- `google.com` resolved fine,
`api-inference.huggingface.co` did not). This wasn't staged; it surfaced
on its own during testing and is documented here rather than glossed
over.

**Impact:** none visible to the user -- `aiService.js`'s `try/catch`
around the Hugging Face call caught the failure and returned
`getSubjectFallback()` instead, so every request still completed with a
201 and a real (fallback) answer, in well under a second. Prometheus
recorded all of it as `status="success"`, since that's genuinely correct
from the app's point of view -- the student got an answer.

**Why this matters:** it's evidence the fallback design in `aiService.js`
works as intended under a real dependency outage, not just in theory.
The one caveat: this means the app can look "100% healthy" by its own
metrics even while its actual AI model integration is completely down --
worth knowing if `brainbytes_ai_response_time_seconds` ever looks
suspiciously fast for a long stretch (see the Metric Dictionary in
`monitoring-docs/metrics-catalog.md`).

## Worked incident #3: memory pressure / OOM kill (real, reproduced)

The course guide's "Memory Pressure Testing" simulation, run for real
using a `docker-compose.override.yml` (Compose auto-merges this, so
`docker-compose.yml` itself never needed editing) capping the backend at
20MB -- deliberately far below what Node needs, to force a real
out-of-memory kill rather than just a slowdown.

```
$ cat docker-compose.override.yml
services:
  backend:
    mem_limit: 20m

$ docker compose up -d --force-recreate backend
$ docker compose ps backend
NAME                      STATUS
brainbytes-ai-backend-1   Restarting (1) 40 seconds ago

$ docker compose logs --tail=6 backend
backend-1  | npm error signal SIGKILL
backend-1  | npm error command sh -c node server.js

$ curl -s -m 5 http://localhost:3000/api/health
(no response -- request timed out)
```
**What happened:** the kernel's OOM killer sent `SIGKILL` to the Node
process as soon as it tried to allocate more than 20MB (Node's baseline
footprint alone exceeds that). Docker's `restart: unless-stopped` policy
then repeatedly restarts it, and it gets killed again immediately -- a
crash-restart loop, not a clean failure.

**Fix and verification:** deleted `docker-compose.override.yml` and
recreated the container, confirmed `docker compose ps` shows `healthy`
again and `/api/health` responds normally. The override approach meant
the real `docker-compose.yml` (with its normal `mem_limit: 512m`) was
never touched or at risk of being committed in a broken state.

**Post-incident review:** a resource limit set too low doesn't cause
graceful degradation -- it causes a hard crash-loop, immediately and
repeatedly. In production this would look like a service that's "up"
per `restart: unless-stopped` but never actually serves a request. The
existing `HighMemoryUsage` Prometheus alert (85% threshold, see
`monitoring-docs/alerts.md`) is aimed at gradual memory growth, not this
kind of instant OOM kill -- worth knowing that alert wouldn't catch this
specific failure mode, since the container never sustains high usage
long enough to trigger it before being killed.

## Worked incident #4: production was down for hours, and the pipeline said everything was fine (real)

Found by accident while checking GitHub's own Deployments page, not from
any alert -- the page showed "BrainBytes Uptime Monitor" failing every
30 minutes for over 13 hours straight, all red. This turned out to be
four separate problems stacked on top of each other, each one hiding the
next, not a single bug.

**1. Identify/isolate.** Checked the live URL directly instead of
trusting the failing-checks page alone:
```
$ curl -s https://brainbytes-ai-production.up.railway.app/api/health
{"status":"error","code":404,"message":"Application not found"}
```
This is Railway's own error, not the app's -- meaning nothing was even
running at that address, not a crash.

**2. Gather information.** Opened the Railway dashboard directly and
found the actual problem wasn't the app -- it was which service was
being deployed to. The service that was easiest to check first (under
this project's own Railway account) turned out to be a stale, unused
one: a deploy stuck waiting on approval for 5 days, no public domain
attached at all, and a failed build from the week before -- also
connected to a teammate's personal GitHub fork as its source, not this
repo. The real, currently-receiving-traffic service turned out to be a
second, completely separate Railway project, reachable only through a
saved deploy token in GitHub Actions -- not visible or accessible from
this account's own Railway dashboard at all.

**Decision point.** With no access to that second project to fix it
directly, the call was made to stop depending on it: generate a new
Railway deploy token scoped to this project's own account, point
`RAILWAY_TOKEN_PRODUCTION` in GitHub at it instead, and create the
missing frontend service fresh under this account so the whole pipeline
deploys somewhere the team actually has full access to. This traded a
short amount of extra setup work for no longer being blocked on
someone else's account to fix production.

**3. Form hypotheses.** First guess was a bad MongoDB connection string
-- wrong. Once the correct project was found, `/api/health` was already
returning `database: connected`. The database was never the problem.

**4. Test hypotheses.** Kept curling `/api/health` and `/api/profiles`
directly after every change, instead of trusting a green checkmark in
GitHub Actions to mean the site was actually live. That caught three
more real problems, one at a time:
- Railway didn't know which folder held the Dockerfile (the service's
  **Root Directory** setting was blank) -- so the build silently used
  the wrong context. Fixed by setting it to `backend` and `frontend`
  for their respective services.
- Railway assigns its own random port to the container at runtime
  (`8080` here) -- but the public domain was still routed to port
  `3000`, the port from the Dockerfile's `EXPOSE` line, not the real
  one. The container was "Online" the whole time; the public URL just
  couldn't reach it. Fixed by editing the domain's target port.
- The frontend code still had the **old, dead backend address
  hard-coded** in `pages/index.js`, left over from before this project's
  Railway setup changed. Fixed by pointing it at the current one.

**5. Implement fix.** Fixed all four, one at a time, confirming with a
direct `curl` after each fix instead of assuming the next pipeline run
would prove it:
```
$ curl -s https://brainbytes-ai-production-e5f7.up.railway.app/api/health
{"status":"ok","database":"connected","timestamp":"2026-07-20T08:53:21.766Z"}

$ curl -s https://brainbytes-ai-production-e5f7.up.railway.app/api/profiles
[{"_id":"6a5611ce...","name":"Incident Test Recovery", ...}, ...]
```

**6. Document / post-incident review.**
- *What happened:* four separate misconfigurations, stacked so that
  fixing one only revealed the next.
- *Why:* part of it was a leftover, duplicate deploy setup from earlier
  in the project that had never been fully cleaned up -- two different
  ways to deploy to what was supposed to be one service, without
  either being visible to the other. Part of it was assuming the
  Dockerfile's default port was the real one, without checking what
  Railway actually assigns at runtime.
- *How detected:* not from a green checkmark in GitHub Actions --
  from checking the real URL by hand, every single time, and not
  moving on until it actually matched what the pipeline claimed.
- *How fixed:* one issue at a time, each one verified on its own before
  moving to the next, instead of changing everything at once and hoping.
- *Prevent next time:* a passing pipeline run proves the *steps*
  succeeded, not that the site is actually reachable -- add a real
  post-deploy check against the live URL's response body, not just its
  exit code. Also: keep exactly one deploy path per service. This
  incident happened largely because two existed for the same service
  without anyone noticing until production had already been down for
  half a day.

Separately, while fixing this: an attempt to rename the working branch
on GitHub was done wrong the first time -- it created a brand-new branch
starting from an old, already-broken commit instead of renaming the
current one. Caught before it was used for anything, by checking the
new branch's commit hash against the expected one before trusting it.
Fixed by deleting the wrong branch and redoing the rename correctly.
Worth including here too: **always check what a "rename" or "merge"
action actually produced, not just that it succeeded without an error.**

## Worked incident #5: a bad merge broke `main`, and CI/CD had already flagged it (real)

Found while investigating incident #4 above, but a separate root cause
-- the `main` branch itself was stuck on a broken state, unrelated to
the Railway deploy problems.

**1. Identify/isolate.** Compared `main` against the branch actually
being worked from: `main` had 7 commits the other branch didn't, and the
other branch had 20 commits `main` didn't -- not just behind, genuinely
different histories in both directions.

**2. Gather information.** Traced `main`'s recent commits and found a
pull request (from a teammate's account) had merged in changes that:
removed the `deploy-staging` and `deploy-production` jobs from
`main.yml` entirely, added a second, incompatible monitoring setup
(a different agent, alongside a second, differently-named copy of the
Prometheus metrics already implemented elsewhere in the project), and
brought back a health-check bug that had already been fixed once before
(`/api/health` always returning success, even with the database down).

One more detail worth noting: GitHub's own commit history showed these
specific commits had **already failed CI checks** at the time they were
pushed -- a red X with only 2 of 6 (or 8) checks passing. The pipeline
had already caught a problem before the merge happened; it went through
anyway.

**3. Form hypotheses.** Given the pattern (deploy jobs missing, a
duplicate monitoring setup, an old bug back from the dead), the most
likely cause was a merge that pulled in an older, disconnected line of
work rather than a fresh mistake on `main` itself.

**4. Test hypotheses.** Compared file contents directly before and
after the suspect merge commit (`docker-compose.yml`, `main.yml`,
`backend/server.js`) to confirm exactly what it had changed, rather than
guessing from the commit message alone.

**5. Implement fix.** Used `git revert`, not `git reset` or a
force-push, specifically because revert adds new commits that undo a
change instead of rewriting or deleting history -- the mistake and the
fix both stay visible in the log. Reverted the merge and the two
commits under it, working backward, three revert commits in total.
After reverting, confirmed the resulting files matched the last
known-good commit exactly (`git diff` between the two showed zero
difference) before pushing.

**6. Document / post-incident review.**
- *What happened:* a merge brought in weeks-old, incompatible work on
  top of the current state of `main`.
- *Why:* two people were both able to push to the same shared branch
  without a required review step catching that the incoming branch was
  far behind and headed in a different direction.
- *How detected:* by comparing branch histories directly, not by
  assuming a merged pull request had already been checked carefully.
- *How fixed:* `git revert`, not a rewrite -- the mistake stays visible
  in the log, along with the fix, instead of disappearing.
- *Prevent next time:* branch protection requiring an up-to-date branch
  and a passing status check before merge would have caught both
  problems here -- the divergence, and the fact that CI was already
  red -- automatically, before the merge was even allowed.

## Incident response for a 1-2 person team

The course guide's "assign an incident owner, assemble a team" framing
assumes a larger org. For this project (solo through most of it, one
additional teammate for CI/CD from Week 5-7 onward, no real users), the
honest version is: whoever notices investigates, there's no on-call
rotation or handoff process, and there's no external communication plan
because there's no one outside the team to notify. The Post-Incident
Review structure (what happened / why / how detected / how fixed / how
to prevent) is still followed for each worked incident above -- that
part scales down fine to a small team; the coordination overhead around
it doesn't need to exist yet.

## Other simulations from the course guide, not run live

For completeness: the guide also suggests a disk-space/CPU-intensive
simulation. That wasn't run for this draft -- five real worked incidents
(bad DB connection string, an organically-discovered AI outage, memory
pressure, a real production outage caused by a chain of Railway
misconfigurations, and a bad merge that broke `main`) already exercise
the same process end-to-end. The same troubleshooting steps above apply
to it too (check `docker compose logs` and `docker compose ps` first,
always).

## Common scenarios (from the course guide, adapted to this app)

### API endpoint returning errors
- **Investigate:** `docker compose logs backend`, check for a recent
  deploy (`git log`), verify Atlas connectivity (`/api/health`), check
  `docker stats` for CPU/memory pressure.
- **Likely causes here specifically:** invalid `profileId` (returns 400,
  by design -- see the `isValidObjectId` checks in `server.js`), a
  genuinely bad DB connection (worked incident #1 above), or Hugging Face
  being unreachable (worked incident #2 above -- but this one is silent,
  not an error).

### High latency in AI responses
- **Investigate:** check whether `brainbytes_ai_response_time_seconds` is
  actually elevated (real model slowness) versus instant (meaning it's
  hitting the local knowledge base or the fallback path, not the model at
  all) -- these look very different and mean different things.
- **Likely causes:** Hugging Face's free inference API cold-starting the
  model, or being rate-limited.

### Container failing to start
- Covered above as worked incident #1 for the database case. The same
  process applies to a bad port mapping or an unset required env var --
  check `docker compose logs` first, always.

## Incident severity classification

| Severity | Meaning | BrainBytes example |
|---|---|---|
| 1 -- Critical | Entire app unavailable | Backend container won't start at all; worked incident #4 -- production unreachable for 13+ hours |
| 2 -- Major | Core feature broken | Worked incident #1 -- messages/profiles can't save; worked incident #3 -- backend crash-loops under an OOM kill; worked incident #5 -- automated deployment removed from `main` |
| 3 -- Minor | Non-critical feature affected | AI falls back to canned answers (worked incident #2) |
| 4 -- Cosmetic | UI glitch, no functional impact | A dashboard panel showing `&mdash;` instead of a real value (fixed in Week 9-10, see `monitoring-docs/dashboard-catalog.md`) |

## Philippine context

Time-zone, SMS-friendly status updates, and connectivity-aware recovery
priorities are already covered in
[`monitoring-docs/philippine-context.md`](../monitoring-docs/philippine-context.md) --
not repeated here.
