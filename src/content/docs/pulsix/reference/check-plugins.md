---
title: Check plugins
description: Built-in check plugins, their parameters and the metrics they produce.
sidebar:
  order: 2
---

Plugins run either on the host (**agent**) or as a synthetic check from one or more
**probes** — the manager, a zone worker, or the agents of a monitoring group. Every
agent binary contains the probe, so no separate component has to be installed to
monitor a website or a port from a given location. See
[Web and port monitoring](/pulsix/user/monitoring/#web-and-port-monitoring).

## Agent plugins

| Plugin | Discovers | Key metrics | Parameters |
|---|---|---|---|
| `cpu` | — | `usage_pct`, `load1/5/15`, `cores` | interval |
| `memory` | — | `used_pct`, `available_bytes`, `swap_used_pct` | interval |
| `disk` | mounts | `used_pct`, `free_bytes`, `days_until_full` | include/exclude patterns |
| `inodes` | mounts | `used_pct` | include/exclude |
| `network` | interfaces | `rx_bytes_s`, `tx_bytes_s`, `errors` | include/exclude |
| `process` | — | `count`, `cpu_pct`, `rss_bytes` | name or pattern, min/max count |
| `service` | units / services | `state` | names or pattern |
| `heartbeat` | — | `last_seen_s` | — |
| `smart` | disks | `health`, `temperature_c`, `reallocated_sectors` | — |
| `docker` | containers | `state`, `restarts`, `cpu_pct`, `mem_bytes` | include/exclude |
| `postgres` | databases | `connections`, `max_connections`, `replication_lag_s`, `slow_queries` | secret |
| `mysql` | databases | `connections`, `slow_queries`, `replication_lag_s` | secret |
| `redis` | — | `connected_clients`, `used_memory_bytes`, `keyspace_hits_pct` | secret |
| `nginx` | — | `active_connections`, `requests_s` | status URL (secret) |
| `apache` | — | `busy_workers`, `requests_s` | status URL (secret) |
| `phpfpm` | pools | `active_processes`, `slow_requests`, `listen_queue` | status URL |
| `script` | from output | as reported | command, args, timeout, secret |

## Synthetic plugins

These run from every probe configured on the check, and each probe records its own
metrics.

| Plugin | Key metrics | Parameters |
|---|---|---|
| `icmp` | `rtt_ms`, `loss_pct` | count, timeout |
| `tcp` | `connect_ms`, `state` | port, timeout, banner match |
| `http` | `status`, `response_ms` plus `dns_ms`, `connect_ms`, `tls_ms`, `ttfb_ms`, `transfer_ms`, `size_bytes`, `redirects` | URL, method, headers, body, secret, redirect handling, timeout, HTTP version, assertions |
| `tls` | `days_until_expiry`, `chain_ok`, `hostname_ok`, `tls_version` | host, port, SNI, expected issuer |
| `dns` | `resolve_ms`, `answers` | name, type, expected answer, resolver |
| `snmp` | as configured | OIDs, community or v3 credentials (secret) |

### HTTP assertion subjects

`status`, `response_time`, `body_contains`, `body_not_contains`, `body_regex`,
`html_selector`, `json_path`, `header`, `redirect_count`, `content_size`,
`tls_days_until_expiry`, `tls_issuer`. Each assertion carries its own severity, and a
failing one is shown on the alert with the value that was actually seen.

## Default rules

Each plugin ships default rules (for example `disk.used_pct >= 85` warning,
`>= 95` critical for 10 minutes). Organization defaults, group and host rules
override them; see [Monitoring](/pulsix/user/monitoring/#rules-and-states).
