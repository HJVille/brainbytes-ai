# Monitoring in the Philippine Context

BrainBytes is meant for Filipino students, most of whom would use it on
mobile data rather than desktop broadband. A few monitoring decisions were
made with that in mind.

## Mobile metrics

`brainbytes_mobile_requests_total{platform}` labels every request as
`ios`, `android`, or `other` based on the User-Agent header. This makes it
possible to check if mobile users specifically are having a worse
experience than the average, instead of that being hidden in an overall
average.

## Data usage

`brainbytes_response_size_bytes{route}` tracks how big responses are.
Mobile data isn't free, so a route that suddenly starts returning much
bigger responses has a real cost for users, not just a performance
concern.

## Intermittent connectivity

`brainbytes_connection_drops_total{reason="client_aborted"}` counts
requests where the client disconnected before getting a response — a rough
stand-in for a dropped connection on an unstable network.

## Threshold adaptations

- `SlowAIResponses` is set at 5 seconds instead of something looser,
  because a slow response feels worse on a mobile connection than on
  broadband.
- `HighMemoryUsage`/`HighCPUUsage` are set at 85% since this project runs
  on free-tier resources, which are more limited than a paid VM.

## Cost optimization

The monitoring stack (Prometheus, Node Exporter, cAdvisor) runs locally
with Docker Compose instead of as extra services on Railway, since Railway
free tier is already limited and running 3 more always-on services there
would compete for that same budget. The existing uptime check
(`.github/workflows/monitor.yml`) is also kept at a 30-minute interval for
the same reason — it was already set up that way before this week's work,
to avoid keeping the free Railway service awake all day.
