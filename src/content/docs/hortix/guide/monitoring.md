---
title: Monitoring
description: Scrape the hub's Prometheus metrics and JSON health endpoint, turn them on and protect them, and use the metric names and example alerts.
sidebar:
  order: 10
---

The hub exposes two endpoints on its web port: `/metrics` for Prometheus and `/health` as a JSON document for probes. Both are off until you set a token.

## Turn them on

Set a bearer token. Any long random string will do:

```sh
openssl rand -hex 32
```

Put it into the hub's environment as `HORTIX_HUB_METRICS_TOKEN`, or into the config file as `hub.metrics_token_file` (a Docker secret is the clean way). A [reload](/hortix/guide/config-as-code/#apply-a-change) applies a new token at once.

```yaml
    environment:
      HORTIX_HUB_METRICS_TOKEN: ${HORTIX_METRICS_TOKEN}
```

Every request must carry `Authorization: Bearer <token>`:

- no token set: `404`, as if the endpoints did not exist;
- missing or wrong token: `401`.

## Prometheus metrics

`GET /metrics` answers in the Prometheus text format. The hub reads its state when scraped and keeps nothing in between.

| Metric | Labels | Meaning |
|---|---|---|
| `hortix_build_info` | `version` | Always 1. The hub's version. |
| `hortix_agent_up` | `agent_id`, `agent` | 1 while the host has a live connection to the hub, else 0. |
| `hortix_job_health` | `agent_id`, `agent`, `job`, `health` | 1 for the job's current health value: `ok`, `warning`, `failed` or `unknown`. |
| `hortix_job_last_run_timestamp_seconds` | `agent_id`, `agent`, `job` | When the last run started, in Unix seconds. |
| `hortix_job_last_success_timestamp_seconds` | `agent_id`, `agent`, `job` | When the last successful run finished. Absent before the first success. |
| `hortix_target_latest_size_bytes` | `target_id`, `target` | The size of the latest backups on the target. |
| `hortix_notifications` | `status` | Notifications in the queue, `pending` or `failed`. |

Revoked hosts and their jobs are left out. A scrape that fails inside the hub answers with a generic error. Details go to the hub's log.

A job's health comes from its last finished run: `failed` when it failed or was missed, `warning` when it was partial or skipped, or when the job has label problems, `unknown` when it never ran or its host is revoked, `ok` otherwise.

Scrape config:

```yaml
scrape_configs:
  - job_name: hortix
    metrics_path: /metrics
    authorization:
      type: Bearer
      credentials_file: /etc/prometheus/hortix_token
    static_configs:
      - targets: ["hortix.example.com:8080"]
```

### Example alerts

```yaml
groups:
  - name: hortix
    rules:
      - alert: HortixJobFailed
        expr: hortix_job_health{health="failed"} == 1
        for: 15m
      - alert: HortixNoRecentBackup
        expr: time() - hortix_job_last_success_timestamp_seconds > 2 * 86400
        for: 30m
      - alert: HortixHostDown
        expr: hortix_agent_up == 0
        for: 10m
      - alert: HortixNotificationsFailing
        expr: hortix_notifications{status="failed"} > 0
```

`hortix_notifications{status="failed"}` counts every delivery that ever failed for good, so it does not fall back to zero. `/health` looks only at the last 24 hours.

## Health endpoint

`GET /health` returns JSON and a status code a probe can act on:

```json
{
  "status": "ok",
  "agents_offline": 0,
  "jobs": { "failed": 0, "ok": 2, "unknown": 0, "warning": 0 },
  "notifications_failed": 0
}
```

The code is `200` and `status` is `ok` when everything is fine. It is `503` and `status` is `degraded` when at least one of these is true:

- a job is `failed`;
- a host is offline (no connection for more than five minutes, counted from the later of its last contact and the hub's start);
- a notification delivery failed for good in the last 24 hours.

Warnings and unknown jobs alone do not make it degraded.

```sh
curl -fsS -H "Authorization: Bearer $HORTIX_METRICS_TOKEN" http://hortix.example.com:8080/health
```

## Beyond metrics

The web interface's **Overview** shows the same signals: hosts online, jobs by health, offline hosts and the size of the latest backups per target. [Notifications](/hortix/guide/notifications/) push the events to you. Use them together: notifications tell you something went wrong, and the metrics tell you when nothing arrived at all.
