---
title: PostgreSQL check
description: Watches a PostgreSQL server's availability, connections, replication, open transactions and database sizes.
sidebar:
  label: PostgreSQL
  order: 41
---

The `postgres` check reports the health of a PostgreSQL server: whether it answers, how
close it is to `max_connections`, how far a standby or its replicas are behind, how old
the oldest open transaction is, and how large each database is. It runs on the host's
agent and is not set up for new organizations. In the check form's plugin picker it is
*PostgreSQL*.

## When to use it

- Alert when a PostgreSQL server stops answering or runs out of connections.
- Watch replication: on a standby its own lag, on any server that streams to replicas
  each replica's lag and state.
- Catch transactions that stay open for a long time and hold back cleanup.
- Follow how the databases grow.

The check only reads. It never changes anything in the server. What all three database
checks share is on [Database checks](/pulsix/reference/checks/database-checks/).

## Platforms

Linux, macOS and Windows. The server can be PostgreSQL 10 or newer, on the same host or
any host the agent can reach. A Unix socket (a `host` starting with `/`) can be used on
Linux and macOS only.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, where it applies,
on or off) are described on [How checks
work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `secret` | Secret | text | none, required | The name of a secret in the host's `agent.yaml`: 1 to 64 characters, letters, digits, `.`, `_` and `-` |
| `databases` | Databases (one per line, empty means every database) | list (one entry per line in the form) | empty | At most 64 names of at most 63 bytes each, no control characters |

**secret** names the [secret](#secret) that holds the server's address and the login.

**databases** limits the size reading (`pg.database_size_bytes`) to the databases named.
Empty means every database that accepts connections, without the templates. The list
does not limit the server's own readings or the replicas: those are always reported.

### In the web interface

Add a check on the host, or on a monitoring group, and pick *PostgreSQL*. For example:

- **Key:** `postgres`
- **Secret:** `pg-main`
- **Databases:** `app` and `analytics` on two lines, or empty for every database

Write the secret into the `agent.yaml` of every host the check runs on before or right
after you save the check.

### In agent.yaml

The check can also be defined on the host itself, next to its secret:

```yaml
secrets:
  pg-main:
    host: 127.0.0.1
    user: monitor
    password: "…"
    sslmode: require
checks:
  local-postgres:
    plugin: postgres
    interval_seconds: 60
    params:
      secret: pg-main
      databases: [app, analytics]
```

The rules for such checks are in [Checks defined on the
host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

### Secret

The secret lives under `secrets:` in the host's `agent.yaml`:

| Field | Default | Meaning |
|---|---|---|
| `host` | `localhost` | One host name or address (no list), or the directory of a Unix socket (starts with `/`) |
| `port` | `5432` | 1 to 65535 |
| `user` | required | The login |
| `password` | empty | |
| `database` | `postgres` | The database to connect to |
| `sslmode` | `prefer` | `disable`, `prefer`, `require`, `verify-ca` or `verify-full`. `prefer` encrypts when the server offers it but does not check the certificate; use `verify-full` when the server is not on this host |
| `sslrootcert` | the system's trusted roots | Absolute path to a CA certificate file, or `system` |
| `sslcert`, `sslkey` | none | A client certificate and its key, absolute paths, always together; not with `sslmode: disable` or a socket directory. The key must be the first block in its file |

```yaml
secrets:
  pg-main:
    host: db1.example.com
    user: monitor
    password: "…"
    sslmode: verify-full
```

Create a **monitoring user** with only what the check needs:

```sql
CREATE ROLE monitor LOGIN PASSWORD '…';
GRANT pg_monitor TO monitor;
```

`pg_monitor` lets the role see all connections and replicas and read every database's
size. See [Secrets for the database
checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks) for every
field and the rules for certificate and key files.

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `pg.up` | the server | 0 or 1 | 1 when the agent connected and queried the server, 0 when it could not |
| `pg.connections` | the server | count | Client connections currently open, the check's own included |
| `pg.max_connections` | the server | count | The server's `max_connections` |
| `pg.connections_pct` | the server | % | `pg.connections` as a percentage of `pg.max_connections` |
| `pg.in_recovery` | the server | 0 or 1 | 1 on a standby, 0 on a primary |
| `pg.replication_lag_seconds` | the server | seconds | On a standby: 0 when everything received has been applied, otherwise the time since the last applied transaction. On a primary: 0 |
| `pg.replication_lag_bytes` | the server | bytes | On a standby: the received but not yet applied log. On a primary: 0 |
| `pg.oldest_xact_seconds` | the server | seconds | Age of the oldest open transaction of any other client connection; 0 when there is none. Autovacuum and other background workers are not counted |
| `pg.database_size_bytes` | each database (item = the database name) | bytes | The database's size |
| `pg.databases_unreported` | the server | count | How many databases were left out of the report, because there are more than 256 or their names are refused; 0 when none |
| `pg.replicas` | the server | count | How many replicas stream from this server right now |
| `pg.replica_lag_bytes` | each replica (item = `replica:<name>@<address>`) | bytes | How much of this server's log the replica has not yet applied |
| `pg.replica_lag_seconds` | each replica | seconds | How far behind the replica is in time; 0 when it has applied everything |
| `pg.replica_state` | each replica | word: `streaming`, `catchup`, `startup` or `stopping` | The replica connection's state |

### Database sizes

Each database is an item named after it. At most 256 databases are reported per round;
the rest are left out and counted in `pg.databases_unreported`, so a rule such as
`pg.databases_unreported > 0` tells you that databases are not being watched. A
database whose name Pulsix refuses as an item name (longer than 512 bytes, invalid text
or a control character) is left out and counted as well.

- A database whose size the monitoring user may not read shows *collection failed* with
  "no privilege to read the size" on its own reading.
- A name in **databases** that the server does not have shows "database does not
  exist".

### Replicas

Any server that streams its log to replicas reports them, a primary as well as a
standby that passes its log on.

- Each replica is an item named `replica:<name>@<address>`. The name is the replica's
  application name and the address is where it connects from, `local` over a Unix
  socket, so two replicas that keep the default name stay apart. A replica that sends
  no name is `replica:<address>`. Two connections with the same name and address are
  reported as the one further behind.
- **databases** does not limit them.
- Backup and archiving tools that stream the log (`pg_basebackup`, `pg_receivewal`,
  `barman_receive_wal`) and the short-lived workers that copy tables for a new
  subscription are not replicas and are left out. Logical subscriptions count.
- A standby that has just connected counts from its first reply.
- At most 64 replicas are reported per round; `pg.replicas` counts them all.
- Right after a write that follows a quiet spell, the server may not know the time lag
  yet. That round leaves `pg.replica_lag_seconds` out rather than showing an error.
- Without `pg_monitor`, `pg.replicas` shows *collection failed* with "no privilege to
  see replication" and no replica items are reported. If the replicas cannot be read
  for another reason, `pg.replicas` shows that reason. The rest of the check is
  unaffected either way.

`pg.replication_lag_seconds` and `pg.replication_lag_bytes` describe the server's own
position as a standby. A primary reports 0 there and its replicas' lag under each
`replica:…` item.

## Default rules

No default rules. Rules you might add:

| Rule | Severity |
|---|---|
| `pg.up < 1` — the server does not answer | crit |
| `pg.connections_pct > 90` — close to `max_connections` | warn |
| `pg.replication_lag_seconds > 300` — a standby is more than five minutes behind | warn |
| `pg.replica_lag_seconds > 60` — a replica is more than a minute behind | warn |
| `pg.replicas < 2` — fewer replicas than expected | warn |
| `pg.oldest_xact_seconds > 3600` — a transaction has been open for an hour | warn |

## Errors

When the server cannot be reached, logged in to or queried, `pg.up` is 0 and every other
server reading shows the reason, for example `postgres: authentication failed (SQLSTATE
28P01)`. The reasons, the missing-secret case and the timeouts are on [Database
checks](/pulsix/reference/checks/database-checks/#when-the-server-cannot-be-read). Codes
from the server: `SQLSTATE 28…` is *authentication failed*, `42501` is *permission
denied*, `57014` (a statement stopped after 5 seconds) is *timed out*; any other is
*server error* with its code.

Texts of this check alone:

| Text | Reading | What to do |
|---|---|---|
| "no privilege to see other sessions" | `pg.connections`, `pg.connections_pct`, `pg.oldest_xact_seconds` | Grant `pg_monitor`. Without it other roles' sessions are hidden, so the numbers would be too low |
| "no privilege to see replication" | `pg.replicas` | Grant `pg_monitor` |
| "no privilege to read the size" | `pg.database_size_bytes` of one database | Grant `pg_monitor`, or `CONNECT` on that database |
| "database does not exist" | `pg.database_size_bytes` of a listed database | Correct the name in **databases** |
| "max_connections is not positive" | `pg.connections_pct` | The server reported an unusable `max_connections` |
| "secret field `sslrootcert` cannot be read" / "… is not a CA file" | `pg.up` | Fix the path or the file's permissions; point it at a PEM CA certificate |
| "secret field `sslcert` needs `sslmode` other than disable" | `pg.up` | A client certificate needs TLS: change `sslmode`, or remove the certificate |
| "secret field `sslcert` needs a TCP host, not a socket directory" | `pg.up` | Use a host name or address with a client certificate |

### Behind PgBouncer

The agent sends `statement_timeout` as a startup parameter when it connects. PgBouncer
refuses that unless it is listed in `ignore_startup_parameters`. Add
`statement_timeout` there, or point the secret at PostgreSQL itself.

## Examples

**A primary with two standbys.** The check on the primary with secret `pg-main` and
**databases** empty. Rules: `pg.replicas < 2` (warn) notices a standby that has gone
away, `pg.replica_lag_seconds > 60` (warn) one that falls behind, and on the standbys
`pg.replication_lag_seconds > 300` (warn).

**A forgotten transaction.** `pg.oldest_xact_seconds > 1800` (warn), with a duration of
5 minutes, finds a session that left a transaction open, which holds back vacuum.

**Database growth.** Set **databases** to `app` and watch the graph of
`pg.database_size_bytes` on the `app` item; `pg.database_size_bytes > 50000000000`
(warn) flags it past 50 GB.

## Related pages

- [Database checks: shared behaviour](/pulsix/reference/checks/database-checks/)
- [Secrets for the database checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks)
- [Watching databases](/pulsix/user/monitoring/#watching-databases)
- [MySQL check](/pulsix/reference/checks/mysql/), [Redis check](/pulsix/reference/checks/redis/)
- [Items and decisions](/pulsix/user/items/)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
