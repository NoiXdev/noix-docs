---
title: Redis check
description: Watches a Redis or Valkey server's availability, memory, clients, replication, evictions and persistence.
sidebar:
  label: Redis
  order: 43
---

The `redis` check reports the health of a Redis or Valkey server: whether it answers,
how close it is to its memory limit, how many clients are connected, its replication
role and link, how many keys it evicts, and whether its snapshots and append-only file
are written. It runs on the host's agent and is not set up for new organizations. In
the check form's plugin picker it is *Redis / Valkey*.

## When to use it

- Alert when a Redis server stops answering or nears its memory limit.
- Watch a replica's link to its primary.
- Notice evictions, which mean the server drops keys to stay within `maxmemory`.
- Catch failed snapshots or append-only file writes before you need the data on disk.

The check only reads (it sends `INFO`, and `AUTH` when a password is set). It never
changes anything in the server. What all three database checks share is on [Database
checks](/pulsix/reference/checks/database-checks/).

## Platforms

Linux, macOS and Windows. The server can be Redis 5 or newer, Valkey, or another server
that speaks the Redis protocol, on the same host or any host the agent can reach. A
Unix socket (`socket`) can be used on Linux and macOS only.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, where it applies,
on or off) are described on [How checks
work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `secret` | Secret (optional) | text | none | The name of a secret in the host's `agent.yaml`: 1 to 64 characters, letters, digits, `.`, `_` and `-` |

**secret** names the [secret](#secret) that holds the server's address and the login.
Without one the check reads `127.0.0.1:6379` without logging in.

### In the web interface

Add a check on the host, or on a monitoring group, and pick *Redis / Valkey*. For a
local server without a password, leave **Secret (optional)** empty. Otherwise, for
example:

- **Key:** `redis`
- **Secret (optional):** `cache`

Write the secret into the `agent.yaml` of every host the check runs on before or right
after you save the check.

### In agent.yaml

The check can also be defined on the host itself:

```yaml
secrets:
  cache:
    host: 127.0.0.1
    user: monitor
    password: "…"
checks:
  local-redis:
    plugin: redis
    interval_seconds: 60
    params:
      secret: cache
```

For a local server without a password, leave out `params` and the secret. The rules for
such checks are in [Checks defined on the
host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

### Secret

The secret, and every field of it, is optional. It lives under `secrets:` in the host's
`agent.yaml`:

| Field | Default | Meaning |
|---|---|---|
| `host` | `127.0.0.1` | Host name or address; an IPv6 address may be written with or without brackets |
| `port` | `6379` | 1 to 65535 |
| `socket` | none | Path of a Unix socket (Linux and macOS); not with `tls` |
| `user` | none | An ACL user (Redis 6 and newer). Needs `password` |
| `password` | none | Without one, no login is attempted |
| `tls` | `false` | `false`, `true` or `skip-verify` |
| `tls_ca`, `tls_server_name` | the system's trusted roots, `host` | The CA file and the name expected in the server's certificate. Only with `tls: true` |
| `tls_cert`, `tls_key` | none | A client certificate and its key, absolute paths, always together. With `tls: true` or `skip-verify` |

```yaml
secrets:
  cache:
    host: cache1.example.com
    user: monitor
    password: "…"
    tls: true
```

A server without an ACL needs no user: set `password` to the server's `requirepass` and
leave `user` out. With ACLs, a user that may only read the server's status is enough:

```
ACL SETUSER monitor on >… +info +auth
```

See [Secrets for the database
checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks) for every
field and the rules for certificate and key files.

## Readings

All readings are reported on the server's own item.

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `redis.up` | the server | 0 or 1 | 1 when the agent connected and queried the server, 0 when it could not |
| `redis.memory_used_bytes` | the server | bytes | Memory the server has allocated for its data |
| `redis.memory_max_bytes` | the server | bytes | The server's `maxmemory`, or, when that is 0 (no limit), the total memory of the machine the server runs on, as the server reports it |
| `redis.memory_pct` | the server | % | `redis.memory_used_bytes` as a percentage of `redis.memory_max_bytes` |
| `redis.clients` | the server | count | Connected clients, the check's own included |
| `redis.role` | the server | word: `primary` or `replica` | The server's replication role |
| `redis.replication_link` | the server | word: `none`, `up` or `down` | `none` on a primary; on a replica whether its link to the primary is up |
| `redis.replication_lag_seconds` | the server | seconds | On a replica, seconds since it last heard from its primary; on a primary, 0 |
| `redis.evicted_keys_per_s` | the server | per second | Keys the server removed per second to stay within `maxmemory` |
| `redis.rdb_last_bgsave_status` | the server | word: `ok` or `err` | How the last snapshot to disk went |
| `redis.rdb_last_save_age_seconds` | the server | seconds | Seconds since the last successful snapshot, or since the server started when there has been none |
| `redis.rdb_changes_since_last_save` | the server | count | Changes not yet in a snapshot |
| `redis.aof_enabled` | the server | 0 or 1 | 1 when the append-only file is on |
| `redis.aof_last_write_status` | the server | word: `ok` or `err` | The last write to the append-only file |
| `redis.aof_last_bgrewrite_status` | the server | word: `ok` or `err` | The last rewrite of the append-only file |
| `redis.loading` | the server | 0 or 1 | 1 while the server loads its data from disk |

- **Replication.** While a replica's link is down, `redis.replication_lag_seconds` shows
  *collection failed* with "replication link is down". A server whose role is neither
  primary nor replica shows "role is not primary or replica" on the three replication
  readings.
- **Evictions.** `redis.evicted_keys_per_s` is a rate (see
  [Rates](/pulsix/reference/checks/how-checks-work/#rates)): absent on the first reading
  and after the server restarted or its counter was reset; the next reading reports again.
- **Persistence.** The persistence readings need no permission beyond the one the check
  already has. The two append-only file statuses are reported with the append-only file
  off too; Redis keeps them `ok` then. The snapshot age is measured on the server's own
  clock where it reports one (Redis 6.2 and newer), so a clock difference between the
  agent and the server does not distort it.
- **Missing fields.** A server that leaves a field out of its answer gives *collection
  failed* on the readings that need it, for example "memory limit unknown" or
  "connected_clients is not reported", and the rest keep reporting.

## Default rules

No default rules. Rules you might add:

| Rule | Severity |
|---|---|
| `redis.up < 1` — the server does not answer | crit |
| `redis.memory_pct > 90` — close to the memory limit | warn |
| `redis.replication_link == "down"` — a replica lost its primary | crit |
| `redis.evicted_keys_per_s > 0` — keys are being evicted | warn |
| `redis.rdb_last_bgsave_status == "err"` — the last snapshot failed | crit |
| `redis.aof_last_write_status == "err"` — writing the append-only file failed | crit |

A server with snapshots switched off shows an ever-growing
`redis.rdb_last_save_age_seconds`, so do not alert on it there;
`redis.rdb_last_bgsave_status == "err"` is the rule to start with.

## Errors

When the server cannot be reached, logged in to or queried, `redis.up` is 0 and every
other reading shows the reason, for example `redis: authentication failed`. The reasons,
the missing-secret case and the timeouts are on [Database
checks](/pulsix/reference/checks/database-checks/#when-the-server-cannot-be-read). Redis
gives no error codes: a refused login is *authentication failed*, a command the ACL user
may not run is *permission denied*, and any other error reply is *server error*.

Texts of this check alone:

| Text | Reading | What to do |
|---|---|---|
| "replication link is down" | `redis.replication_lag_seconds` | The replica cannot reach its primary; look at the replica's log |
| "replication lag is unknown" | `redis.replication_lag_seconds` | The replica's link is up but it reports no time since it last heard from the primary |
| "memory limit unknown" | `redis.memory_max_bytes`, `redis.memory_pct` | The server reports neither `maxmemory` nor its machine's memory; set `maxmemory` |
| "connected_clients is not reported" and the like | the reading that needs the field | The server's `INFO` lacks that field; usually a server that speaks the protocol but is not Redis |
| "secret field `password` is required" | `redis.up` | A `user` needs a `password` |
| "secret field `tls` is not false for a socket" | `redis.up` | TLS cannot be used over a Unix socket |

### TLS left at false

With `tls` left at `false` (the default) the password is sent unencrypted. When the
server is not on the same host, use `true` or `skip-verify`; `true` also checks the
server's certificate.

## Examples

**A cache with a memory limit.** No secret, so the check reads the local server.
Rules: `redis.memory_pct > 90` (warn) and `redis.evicted_keys_per_s > 0` (warn) with a
duration of 10 minutes.

**A replica.** The check on the replica with secret `cache`. Rule:
`redis.replication_link == "down"` (crit) with a duration of 2 minutes.

**Persistence.** On a server that keeps data on disk: `redis.rdb_last_bgsave_status ==
"err"` (crit), and with the append-only file on `redis.aof_last_write_status == "err"`
(crit).

## Related pages

- [Database checks: shared behaviour](/pulsix/reference/checks/database-checks/)
- [Secrets for the database checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks)
- [Watching databases](/pulsix/user/monitoring/#watching-databases)
- [PostgreSQL check](/pulsix/reference/checks/postgres/), [MySQL check](/pulsix/reference/checks/mysql/)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
