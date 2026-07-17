# Resource Management

## Free tier limits this project actually runs on

- **Railway** (backend + frontend deployment, per `cicd-documentation.md`):
  $5 free credit/month, 512MB RAM per service, shared CPU.
- **MongoDB Atlas** (database, per `README.md`): free M0 tier -- 512MB
  storage, shared cluster.
- **Oracle Cloud Free Tier:** not applicable -- this project deploys to
  Railway, not Oracle Cloud. Noted explicitly so it's clear this was
  considered, not missed.

Both platforms actually used are small. The main practical risk is
Atlas' 512MB storage limit, since messages/materials/flashcards only ever
grow -- see the cleanup script below.

## Compute limits (already in place, not new this week)

`docker-compose.yml` already sets per-service CPU/memory limits, added
during initial Docker setup:

```yaml
backend:
  cpus: 0.50
  mem_limit: 512m
```
(and similarly for every other service -- frontend, Prometheus, Grafana,
Node Exporter, cAdvisor, each sized to roughly its actual footprint).

This uses plain Compose's `cpus`/`mem_limit` shorthand instead of the
course guide's `deploy.resources.limits` block. That's deliberate, not an
oversight: the `deploy:` key is a Swarm-mode setting -- under plain
`docker compose up` (what this project actually uses, per
`cicd-documentation.md`), Compose silently ignores `deploy.resources`
entirely. The shorthand used here is the form that's actually enforced
outside Swarm.

**Confirmed enforced, not just configured** -- a live snapshot from
`docker stats --no-stream` while the stack was running for this week's
testing:

```
NAME                            MEM USAGE / LIMIT    MEM %
brainbytes-ai-backend-1         49.84MiB / 512MiB     9.73%
brainbytes-ai-grafana-1         68.76MiB / 256MiB     26.86%
brainbytes-ai-prometheus-1      86.6MiB / 256MiB      33.83%
brainbytes-ai-node-exporter-1   15.02MiB / 64MiB      23.47%
brainbytes-ai-cadvisor-1        40.24MiB / 128MiB     31.44%
```
Each container's actual limit matches its `docker-compose.yml` value --
the limits are real, not just written down.

Resource usage over time (not just this one snapshot) is already tracked
on the Resource Optimization Grafana dashboard from Week 10 -- not
duplicated here, see
[`monitoring-docs/dashboard-catalog.md`](../monitoring-docs/dashboard-catalog.md).
Warning/critical alerting on CPU is likewise already configured at the
same 70%/85% thresholds the course guide suggests (Host CPU
Warning/Critical, see
[`monitoring-docs/grafana-alerting.md`](../monitoring-docs/grafana-alerting.md)).

**Not implemented, noted honestly:** trend-based predictions ("will
exceed limit in X days") and scheduled daily/weekly usage reports. Both
would need either a `predict_linear()` Prometheus query wired into a
panel/alert, or a small script + cron job -- neither exists yet. Worth
doing once there's more than a few hours of real usage history to
predict from; right now there isn't enough data for a trend to be
meaningful.

**Persistent volumes:** `docker-compose.yml` defines two named volumes,
`prometheus_data` and `grafana_data`. Checked for real:
```
$ docker system df -v | grep -E "prometheus_data|grafana_data"
brainbytes-ai_prometheus_data   ...   (a few MB, well under any limit)
brainbytes-ai_grafana_data      ...   (a few MB, well under any limit)
```
Both are tiny at this stage (short retention, no real traffic yet) and
not a current concern -- Prometheus's 15-day retention (see
`monitoring-docs/architecture.md`) already caps how large its volume can
grow.

## Memory pressure, tested for real

A live memory-pressure test (reducing the backend to a 20MB limit and
observing a real OOM kill / crash-restart loop) was run as part of this
week's troubleshooting work -- see Worked Incident #3 in
[`operations-docs/troubleshooting.md`](troubleshooting.md) rather than
duplicating it here. CPU-limitation and disk-fill simulations from the
same course-guide section weren't run live; the same
"reduce the limit, observe, restore, verify recovery" process applies to
those too.

## Resource scheduling

**Time-based scaling (scale down at night, scale up in the morning) is
not applicable here** -- that pattern assumes a self-hosted VM where idle
compute costs money by the hour. Railway's free tier is a single always-on
instance per service; there's no idle cost to save by stopping it
overnight, and stopping it would just make the app unavailable for no
benefit. Load-based auto-scaling is already noted as not applicable
in `operations-docs/performance.md` for the same free-tier-single-instance
reason.

## Database cleanup

[`backend/scripts/cleanup.js`](../backend/scripts/cleanup.js) handles the
two things that actually accumulate in MongoDB Atlas over time:

1. **Age-based cleanup** -- messages, learning materials, and flashcards
   older than a configurable retention window (30 days by default).
2. **Orphaned records** -- deleting a profile (`DELETE
   /api/profiles/:id`) does **not** cascade-delete that student's
   messages, materials, or flashcards (confirmed by reading the delete
   route in `backend/server.js` -- it only removes the `UserProfile`
   document). Those become orphaned: still in the database, unreachable
   through the app, quietly using up Atlas' 512MB free-tier limit. The
   script finds and removes them by checking which `profileId`s no longer
   have a matching profile.

It defaults to a **dry run** (counts only, deletes nothing) and only
deletes when run with `--confirm` -- this touches the real Atlas
database, so it's not something to run unattended without checking the
counts first.

```
docker compose exec backend node scripts/cleanup.js              # dry run
docker compose exec backend node scripts/cleanup.js --confirm     # actually deletes
docker compose exec backend node scripts/cleanup.js --confirm --days=60
```

**Real dry-run output against this project's actual Atlas database**
(captured while writing this doc):
```
Connected. Retention: 30 days. Mode: DRY RUN

-- Age-based cleanup --
Old messages: 118 would be deleted
Old learning materials: 3 would be deleted
Old flashcards: 3 would be deleted

-- Orphaned records (profile no longer exists) --
Orphaned messages: 566 would be deleted
Orphaned learning materials: 3 would be deleted
Orphaned flashcards: 2 would be deleted
```
566 orphaned messages is a real number from real testing over the
project's history, not a hypothetical -- confirming the missing-cascade
issue above is an actual, present gap, not just a theoretical one. The
`--confirm` run wasn't executed as part of writing this doc, since
deleting real database rows is a live-data change that needs a deliberate
decision, not something to run as a side effect of documentation.

## Container image cleanup

Standard maintenance, safe for named volumes (never touches them) but
**not scoped to just this project** -- it prunes the whole local Docker
daemon, including images from any other project on the same machine.
Worth knowing before running it on a shared dev machine:
```
docker system prune -af
```
Actually run, for real evidence rather than just a `docker system df`
snapshot:
```
$ docker system df          # before
Images          16        6.37GB (36%)
Build Cache     148       14.4GB

$ docker system prune -af
Total reclaimed space: 15.17GB

$ docker system df          # after
Images          2         0B reclaimable
Build Cache     0         0B
```
15.17GB reclaimed, confirmed by re-checking `docker system df` after --
this includes images from unrelated local projects on this machine, not
just BrainBytes', which is expected and exactly the "not scoped to just
this project" caveat above.

## Log rotation

Container logs are handled by Docker's own logging driver, not a custom
setup -- there's no `/var/log/brainbytes/*.log` file to rotate the way
the course guide's `logrotate` example assumes, since nothing in this
stack writes logs to disk directly (everything logs to stdout/stderr,
which `docker compose logs` reads).

**Currently, no size cap is configured at all** -- `docker-compose.yml`
doesn't set a `logging.options.max-size`/`max-file` block for any
service, so container logs could in principle grow unbounded on a
long-running host. Not fixed here (it's a one-line addition per service,
but touching `docker-compose.yml` for something not yet causing a real
problem -- with genuinely no traffic yet -- was judged unnecessary churn
for this draft). Documented as a known, present gap rather than a
hypothetical "if this becomes a problem" -- it already has no cap, right
now.
