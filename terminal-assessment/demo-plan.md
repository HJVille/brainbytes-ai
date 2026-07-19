# Terminal Assessment Demo Plan (Draft)

A ~15-18 minute live demo for the Week 12 presentation, covering the
whole system -- not just monitoring. The monitoring/alerting portion
reuses `monitoring-docs/demo-plan.md` rather than duplicating it; this
plan adds the app, CI/CD, and incident sections around it.

## Environment setup (before presenting)

- `docker compose up -d` -- full stack running locally.
- Confirm `.env` has real credentials (not the incident-simulation
  values used while writing `operations-docs/troubleshooting.md`).
- Have a second terminal ready for `docker compose logs -f backend`.
- Backup plan if live demo fails: screenshots in
  `monitoring-docs/screenshots/` and the real command output already
  captured in `operations-docs/troubleshooting.md` and
  `operations-docs/performance.md` stand in for a live run.

## Flow

**1. Application functionality (2 min)**
Open the chat interface, ask a question, show the AI (or fallback)
response and subject detection working.

**2. CI/CD pipeline (3 min)**
Make a trivial code change, push it, and show the GitHub Actions run
(lint/test → scan → build → deploy) through to the post-deploy health
check passing. If pushing live is too slow/risky during the actual
presentation, show a recent completed run in the Actions tab instead --
say so plainly rather than pretending it's live.

**3. Monitoring dashboards (4 min)**
Follow steps 2-5 of `monitoring-docs/demo-plan.md` -- System Overview,
Application Performance, Error Analysis, Resource Optimization + User
Experience, running `simulate-traffic.js` scenarios to show live data.

**4. Alerting: trigger and resolve (3-4 min)**
Follow step 6 of `monitoring-docs/demo-plan.md` -- the Host CPU alert is
the one realistic to trigger and resolve live; see that file's honest
table of which of the 8 alerts can/can't actually be forced.

**5. Incident response (3 min)**
Live version of one of the worked incidents in
`operations-docs/troubleshooting.md` -- either works, both already run
for real once (not a rehearsal of something untested):
- **Bad DB connection string:** break `MONGODB_URI` in `.env`, recreate
  the backend, show `docker compose ps` reporting "healthy" while
  `/api/health` actually reports `database: "connecting"` -- the point
  being that the container health check alone would miss this. Fix it,
  show recovery.
- **Memory pressure:** add a `docker-compose.override.yml` capping the
  backend at 20MB, recreate, show the real `SIGKILL`/crash-restart loop
  in `docker compose logs`, delete the override, show recovery.

**6. Wrap-up (1-2 min)**
Recap: full app, automated pipeline, 5 dashboards, 16 alert rules across
two alerting systems, a load test, and incidents that have actually been
reproduced for real, not just described.

## Known open items going into Week 12

Same list as `documentation-inventory.md`'s "Known gaps" section --
worth restating here since they directly affect the demo:
- The two leftover test profiles in Atlas from this week's testing
  should be cleaned up (or left and mentioned) before presenting.
- The consolidated architecture diagram isn't done yet -- the
  presentation should show the two partial diagrams and say so, not
  pretend one unified diagram exists.
