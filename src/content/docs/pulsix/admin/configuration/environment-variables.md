---
title: Environment variables
description: Every environment variable the Pulsix manager and worker read.
sidebar:
  order: 1
---

## Manager

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PULSIX_DATABASE_URL` | yes | — | Connection string of the database service |
| `PULSIX_MASTER_KEY` | yes | — | 32 bytes as 64 hex characters; encrypts stored secrets |
| `PULSIX_PUBLIC_URL` | yes | — | Absolute URL users open in the browser; also used for passkeys and links in mails |
| `PULSIX_LISTEN` | no | `:8080` | HTTP listen address |
| `PULSIX_WORKER_LISTEN` | no | `:8443` | Listen address for worker connections |
| `PULSIX_STATUS_DOMAIN` | no | — | Base domain for public status pages (`<slug>.<domain>`) |
| `PULSIX_EMBEDDED_WORKER` | no | `true` | Run the built-in worker for the `default` zone |
| `PULSIX_LOG_LEVEL` | no | `info` | `debug`, `info`, `warn`, `error` |

Mail settings are stored in the instance settings (set during first setup or under
*Instance settings → Mail*) rather than in environment variables, so they can be
changed without a restart.

## Worker

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PULSIX_MANAGER_ADDR` | yes | — | `host:port` of the manager's worker endpoint |
| `PULSIX_WORKER_TOKEN` | first start | — | Registration token created under *Workers* |
| `PULSIX_ZONE` | yes | — | Zone slug this worker serves |
| `PULSIX_AGENT_LISTEN` | no | `:8443` | Listen address for agent connections |
| `PULSIX_DATA_DIR` | no | `/var/lib/pulsix` | Certificates, repository cache, job workspaces |

:::note[Availability]
Worker variables apply from v0.2 (playbook runs) and v0.3 (agent connections).
:::
