# Resource Management

## Free tier limits this project actually runs on

- **Railway** (backend + frontend deployment, per `cicd-documentation.md`):
  $5 free credit/month, 512MB RAM per service, shared CPU.
- **MongoDB Atlas** (database, per `README.md`): free M0 tier -- 512MB
  storage, shared cluster.

Both are small. The main practical risk is Atlas' 512MB storage limit,
since messages/materials/flashcards only ever grow -- see the cleanup
script below.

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
Warning/critical alerting on CPU is likewise already configured (Host CPU
Warning/Critical, see
[`monitoring-docs/grafana-alerting.md`](../monitoring-docs/grafana-alerting.md)).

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

Standard maintenance, safe to run any time (only removes unused
images/containers, never named volumes with real data):
```
docker system prune -af
```
Current usage on this machine, for reference:
```
TYPE            TOTAL     RECLAIMABLE
Images          16        5.478GB (31%)
Build Cache     148       10.31GB
```

## Log rotation

Container logs are handled by Docker's own logging driver, not a custom
setup -- there's no `/var/log/brainbytes/*.log` file to rotate the way
the course guide's `logrotate` example assumes, since nothing in this
stack writes logs to disk directly (everything logs to stdout/stderr,
which `docker compose logs` reads). If log volume ever becomes a real
problem, the fix is a `logging.options.max-size`/`max-file` block per
service in `docker-compose.yml`, not a separate logrotate config.
