FROM grafana/agent:v0.43.3

COPY agent-config.river /etc/agent/config.river

ENTRYPOINT ["grafana-agent", "run", "/etc/agent/config.river"]
