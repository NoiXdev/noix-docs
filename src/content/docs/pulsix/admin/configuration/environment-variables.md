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
| `PULSIX_STATUS_DOMAIN` | no | — | Base domain for public status pages (`<slug>.<domain>`) |
| `PULSIX_GRPC_LISTEN` | no | disabled | Listen address for worker connections. Set this (e.g. `:8444`) to accept any worker at all, built-in or added |
| `PULSIX_GRPC_SERVER_NAME` | no | the manager's own name | The name the worker connection's certificate is issued for. Only needed if `PULSIX_GRPC_LISTEN` binds every interface (the usual case) and you want workers to verify a specific name; every worker's own `PULSIX_MANAGER_SERVER_NAME` must then match it |
| `PULSIX_EMBEDDED_WORKER` | no | `0` (`1` in the Compose file) | Run the built-in worker for the organization's `default` zone. Requires `PULSIX_GRPC_LISTEN` to be set |
| `PULSIX_RETEST_INTERVAL` | no | `1h` | How often the daily connection re-test scheduler checks for hosts due a test (the 24-hour cadence itself does not change) |

Mail settings are stored in the instance settings (set during first setup or under
*Instance settings → Mail*) rather than in environment variables, so they can be
changed without a restart.

## Worker

A worker's connection details are not something you choose freely — enrolling it
(see [Workers and zones](/pulsix/admin/configuration/workers-and-zones/)) prints the
values below for you to set.

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PULSIX_MANAGER_ADDR` | yes | — | `host:port` of the manager's worker endpoint |
| `PULSIX_WORKER_CERT` | yes | — | Path to this worker's certificate (from enrollment) |
| `PULSIX_WORKER_KEY` | yes | — | Path to this worker's private key (from enrollment) |
| `PULSIX_CA_CERT` | yes | — | Path to the manager's own certificate authority (from enrollment) |
| `PULSIX_MANAGER_SERVER_NAME` | no | derived from `PULSIX_MANAGER_ADDR` | The name to verify the manager's certificate against — set this if it does not match the host part of `PULSIX_MANAGER_ADDR` (see the manager's `PULSIX_GRPC_SERVER_NAME` above) |
| `PULSIX_WORKER_DATA_DIR` | no | `/var/lib/pulsix-worker` | Repository cache and job workspaces |
| `PULSIX_WORKER_ZONES` | no | the zone from enrollment | Comma-separated zone ids to serve, if different from what enrollment set |
| `PULSIX_ANSIBLE_RUNNER_BIN` | no | `ansible-runner` | Path to the Ansible runner binary, if not on `PATH` |
| `PULSIX_ANSIBLE_BIN` | no | `ansible-playbook` | Path to the `ansible-playbook` binary, if not on `PATH` |
| `PULSIX_CLAIM_INTERVAL` | no | `3s` | How often an idle worker checks for a new job |
| `PULSIX_MAX_CONCURRENT` | no | `1` | Jobs run at once (v0.2 supports exactly one) |

:::note[Availability]
Worker variables apply from v0.2 (playbook runs); agent-related variables arrive with
v0.3.
:::
