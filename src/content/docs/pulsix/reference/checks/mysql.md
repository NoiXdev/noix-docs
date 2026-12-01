---
title: MySQL check
description: Watches a MySQL or MariaDB server's availability, connections, replication, slow queries and, on request, schema sizes.
sidebar:
  label: MySQL
  order: 42
---

The `mysql` check reports the health of a MySQL or MariaDB server: whether it answers,
how close it is to `max_connections`, how replication is doing, how many slow queries
it sees and, if you switch it on, how large each schema is. It runs on the host's agent
and is not set up for new organizations. In the check form's plugin picker it is
*MySQL / MariaDB*.

## When to use it

- Alert when a MySQL or MariaDB server stops answering or runs out of connections.
- Watch a replica: whether replication runs and how far it is behind its source.
- Notice a rise in slow queries.
- Follow how the schemas grow.

The check only reads. It never changes anything in the server. What all three database
checks share is on [Database checks](/pulsix/reference/checks/database-checks/).

## Platforms

Linux, macOS and Windows. The server can be MySQL 8.0 or newer, or MariaDB 10.5.9 or
newer, on the same host or any host the agent can reach.

- A Unix socket (`socket`) can be used on Linux and macOS.
- A named pipe (`pipe`) can be used on Windows only, and only for a server on the same
  machine. Elsewhere the secret is refused with "secret field `pipe` is only available
  on Windows".

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, where it applies,
on or off) are described on [How checks
work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `secret` | Secret | text | none, required | The name of a secret in the host's `agent.yaml`: 1 to 64 characters, letters, digits, `.`, `_` and `-` |
| `schema_sizes` | Report the size of each schema | on/off | off | on or off |

**secret** names the [secret](#secret) that holds the server's address and the login.

**schema_sizes** adds the size of each schema (data and indexes) and a count of the
schemas left out. It is off by default because the query behind it can be slow on a
server with very many tables. See [Schema sizes](#schema-sizes).

### In the web interface

Add a check on the host, or on a monitoring group, and pick *MySQL / MariaDB*. For
example:

- **Key:** `mysql`
- **Secret:** `mysql-main`
- **Report the size of each schema:** on

Write the secret into the `agent.yaml` of every host the check runs on before or right
after you save the check.

### In agent.yaml

The check can also be defined on the host itself, next to its secret:

```yaml
secrets:
  mysql-main:
    host: 127.0.0.1
    user: monitor
    password: "…"
checks:
  local-mysql:
    plugin: mysql
    interval_seconds: 60
    params:
      secret: mysql-main
      schema_sizes: true
```

The rules for such checks are in [Checks defined on the
host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

### Secret

The secret lives under `secrets:` in the host's `agent.yaml`:

| Field | Default | Meaning |
|---|---|---|
| `host` | `127.0.0.1` | Host name or address; an IPv6 address may be written with or without brackets |
| `port` | `3306` | 1 to 65535 |
| `socket` | none | Path of a Unix socket (Linux and macOS); `host` and `port` are then not used |
| `pipe` | none | Windows only: a named pipe on the same machine, `MySQL` or `\\.\pipe\MySQL`; not together with `socket` |
| `user` | required | The login |
| `password` | empty | |
| `tls` | `preferred` | `false`, `preferred`, `true` or `skip-verify` |
| `tls_ca` | the system's trusted roots | Absolute path to a CA certificate file. Only with `tls: true` |
| `tls_server_name` | `host` | The name expected in the server's certificate. Only with `tls: true` |
| `tls_cert`, `tls_key` | none | A client certificate and its key, absolute paths, always together. With any `tls` other than `false` |

```yaml
secrets:
  mysql-main:
    host: db1.example.com
    user: monitor
    password: "…"
    tls: true
```

Create a **monitoring user** with only what the check needs. On MySQL 8.0 and newer:

```sql
CREATE USER 'monitor'@'127.0.0.1' IDENTIFIED BY '…';
GRANT REPLICATION CLIENT ON *.* TO 'monitor'@'127.0.0.1';
```

On MariaDB use `GRANT REPLICA MONITOR` (or its other name `SLAVE MONITOR`) instead. For
schema sizes, also `GRANT SHOW VIEW ON *.* TO 'monitor'@'127.0.0.1'`, which reads no
data.

Use the address the server sees the agent coming from in the user name. The agent
connects over TCP to `127.0.0.1` by default, and a server that does not resolve host
names matches `'monitor'@'localhost'` for socket logins only: use `'localhost'` together
with the `socket` field. For a server in a container, the address is usually the
container network's gateway. See [Secrets for the database
checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks) for every
field, the rules for certificate and key files and named pipes.

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `mysql.up` | the server | 0 or 1 | 1 when the agent connected and queried the server, 0 when it could not |
| `mysql.connections` | the server | count | Client connections currently open, the check's own included |
| `mysql.max_connections` | the server | count | The server's `max_connections` |
| `mysql.connections_pct` | the server | % | `mysql.connections` as a percentage of `mysql.max_connections` |
| `mysql.replication_state` | the server | word: `none`, `running`, `connecting` or `stopped` | `none`: not a replica. `running`: both replication threads run. `connecting`: the server is connecting to its source. `stopped`: anything else |
| `mysql.replication_lag_seconds` | the server | seconds | Seconds behind the source; 0 on a server that is not a replica |
| `mysql.slow_queries_per_s` | the server | per second | Slow queries per second, by the server's own slow-query counter |
| `mysql.schema_size_bytes` | each schema (item = the schema name) | bytes | With **schema_sizes** on: the schema's data and index size |
| `mysql.schemas_unreported` | the server | count | With **schema_sizes** on: how many schemas were left out, because there are more than 256 or their names are refused; 0 when none |

### Replication

- With several replication sources (every channel on MySQL, every named connection on
  MariaDB) all of them are judged: the state is the worst one and the lag is the
  largest. MySQL Group Replication's internal channels are ignored.
- A replica that is not running shows *collection failed* with "replication is not
  running" on the lag reading, and one that runs but cannot tell its lag shows
  "replication lag is unknown". An unknown lag is never shown as 0.
- Error texts from the replication threads are never reported, because they can quote
  statements and data.

### Slow queries

`mysql.slow_queries_per_s` is a rate (see
[Rates](/pulsix/reference/checks/how-checks-work/#rates)). It is absent on the first
reading, after the server restarted or its counter was reset, and the next reading
reports again.

### Schema sizes

With **schema_sizes** on, each schema is an item named after it, without the system
schemas (`mysql`, `information_schema`, `performance_schema`, `sys`), at most 256.

- The server stops the query after 4.5 seconds. If it fails or times out, only
  `mysql.schemas_unreported` shows the error, and the rest of the check keeps working.
- The login needs to see the tables: `SHOW VIEW` is enough. Schemas it cannot see are not
  reported, and a schema whose tables it cannot see reads 0, like a schema without
  tables. If every schema reads 0, the login is most likely missing `SHOW VIEW`.
- On MySQL 8 the sizes come from the server's statistics cache, which refreshes about
  once a day by default (`information_schema_stats_expiry`). MariaDB opens every table,
  which is what makes the query slow on servers with very many tables.
- A schema whose name Pulsix refuses as an item name (longer than 512 bytes, invalid
  text or a control character) is left out and counted in `mysql.schemas_unreported`.

## Default rules

No default rules. Rules you might add:

| Rule | Severity |
|---|---|
| `mysql.up < 1` — the server does not answer | crit |
| `mysql.connections_pct > 90` — close to `max_connections` | warn |
| `mysql.replication_state == "stopped"` — a replica has stopped replicating | crit |
| `mysql.replication_lag_seconds > 300` — a replica is more than five minutes behind | warn |
| `mysql.schemas_unreported > 0` — schemas are not being watched | warn |

## Errors

When the server cannot be reached, logged in to or queried, `mysql.up` is 0 and every
other server reading shows the reason, for example `mysql: authentication failed (error
1045)`. The reasons, the missing-secret case and the timeouts are on [Database
checks](/pulsix/reference/checks/database-checks/#when-the-server-cannot-be-read).
Server codes 1044, 1045, 1130, 1698, 1820 and 1862 are *authentication failed* (1130:
the user's host part does not match where the agent connects from); 1142, 1143, 1227 and
1370 are *permission denied*; any other is *server error* with its code.

**Any failed query counts as the server being down.** A user without the `REPLICATION
CLIENT` privilege (`REPLICA MONITOR` on MariaDB) therefore reads `mysql.up = 0` with
"permission denied" and the server's error code, not a partial reading.

Texts of this check alone:

| Text | Reading | What to do |
|---|---|---|
| "replication is not running" | `mysql.replication_lag_seconds` | Start replication, or look at the replica's own status on the server |
| "replication lag is unknown" | `mysql.replication_lag_seconds` | Replication runs but the server cannot tell its lag yet |
| "max_connections is not positive" | `mysql.connections_pct` | The server reported an unusable `max_connections` |
| "secret field `pipe` is only available on Windows" | `mysql.up` | Use `host` and `port`, or `socket` |
| "secret field `pipe` cannot be combined with `socket`" | `mysql.up` | Keep one of the two |
| "secret field `tls_ca` needs `tls` true" | `mysql.up` | Set `tls: true`, or remove `tls_ca` (likewise `tls_server_name`) |

### TLS left at preferred

With `tls` left at `preferred` (the default) the agent neither checks the server's
certificate nor refuses a connection without encryption. When the server is not on the
same host, set `tls` to `true`, which needs a server certificate the host trusts (the
system's, or the CA in `tls_ca`). MySQL's automatically generated certificate is
self-signed: give its CA in `tls_ca`, or use `skip-verify` for an encrypted connection
that is not verified.

## Examples

**A replica.** The check on the replica with secret `mysql-main`. Rules:
`mysql.replication_state == "stopped"` (crit) and `mysql.replication_lag_seconds > 120`
(warn) with a duration of 5 minutes.

**Slow queries.** `mysql.slow_queries_per_s > 5` (warn) with a duration of 10 minutes
catches a lasting rise rather than one slow report.

**Schema growth.** Switch **Report the size of each schema** on, grant `SHOW VIEW`, and
watch the graph of `mysql.schema_size_bytes` on each schema item.

## Related pages

- [Database checks: shared behaviour](/pulsix/reference/checks/database-checks/)
- [Secrets for the database checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks)
- [Watching databases](/pulsix/user/monitoring/#watching-databases)
- [PostgreSQL check](/pulsix/reference/checks/postgres/), [Redis check](/pulsix/reference/checks/redis/)
- [Items and decisions](/pulsix/user/items/)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
