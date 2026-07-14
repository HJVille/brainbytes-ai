# Presentation Outline (Draft)

Structure for the Week 12 Terminal Assessment presentation, timed per the
course guide. Not yet rehearsed -- timing is a target, not a measured
result (see `documentation-inventory.md`).

Team: Harty Joy G. Villegas (HJVille) -- Full-Stack/DevOps; Broose Henrik
Membreve (Brshnrk18) -- CI/CD/Deployment. Roles per `README.md`'s Team
Members table.

## 1. Introduction (2-3 min)
- What BrainBytes is: an AI tutoring chat app for Filipino students,
  with subject detection and a Filipino-language vocabulary/grammar
  knowledge base.
- Team's approach: solo-built through MS1, CI/CD and deployment joined
  by a second teammate from Week 5-7 onward.
- Key technologies: Docker, GitHub Actions, Railway, MongoDB Atlas,
  Prometheus, Grafana.

## 2. System Architecture (3-4 min)
- Walk through `terminal-assessment/system-architecture.md`.
- Be upfront about the diagram gap: two partial diagrams exist, no
  single current one yet (planned before this section is finalized).
- Component interactions: frontend → backend → MongoDB Atlas / Hugging
  Face, Prometheus pulling metrics, Grafana querying Prometheus.

## 3. DevOps Implementation (8-10 min)
- Containerization: `docker-compose.yml`, per-service resource limits.
- CI/CD: lint/test → Trivy scan → build/push to GHCR → Railway deploy →
  post-deploy smoke tests (`cicd-documentation.md`).
- Monitoring: Prometheus metrics, 5 Grafana dashboards, 16 alert rules
  across both alerting systems (`monitoring-docs/`).
- Operations (Week 11): performance baselines + k6 load test, two real
  troubleshooting incidents, resource limits verified live, DB cleanup
  script (`operations-docs/`).

## 4. Live Demonstration (5-7 min)
Detailed step-by-step in `terminal-assessment/demo-plan.md`. Covers:
chat interface, a CI/CD-triggered deploy, the Grafana dashboards, and
triggering + resolving a real incident live.

## 5. Documentation Overview (2-3 min)
- Point at `terminal-assessment/documentation-inventory.md` -- what's
  complete, what's a known gap, and why (not hiding the two open items:
  the missing consolidated diagram, the two leftover test DB rows).
- Highlight the two real (not staged-for-show) incidents in
  `operations-docs/troubleshooting.md` as evidence of actual
  troubleshooting, not just a written process.

## 6. Lessons Learned (2-3 min)
- Real, specific challenges hit this project, not generic ones:
  - cAdvisor can't identify containers on this Docker Desktop setup
    (containerd snapshotter incompatibility) -- worked around with
    host-level metrics, documented rather than hidden.
  - A git identity mismatch (commits under two different names) had to
    be found and corrected across history.
  - The Week 11 load test revealed the AI fallback path is fast and
    reliable, but also that it can mask a fully-down AI dependency from
    metrics that only measure success/failure, not "did it really call
    the model."
- Future improvements: a real consolidated architecture diagram, fixing
  the HTTP status-code/healthcheck gaps found during Week 11
  troubleshooting, an automated (not manual-`--confirm`) DB cleanup
  schedule once there's more confidence in it.
