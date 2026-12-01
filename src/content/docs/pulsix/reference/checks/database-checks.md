---
title: "Database checks: shared behaviour"
description: What the PostgreSQL, MySQL and Redis checks have in common, from the login secret to the fixed error reasons.
sidebar:
  label: Database checks
  order: 40
---

Three checks watch a database server: [`postgres`](/pulsix/reference/checks/postgres/)
(PostgreSQL), [`mysql`](/pulsix/reference/checks/mysql/) (MySQL and MariaDB) and
[`redis`](/pulsix/reference/checks/redis/) (Redis and Valkey). They report whether the
server answers, how full its connection and memory limits are, and how replication is
doing. This page covers what the three share; each check's own page has its parameters
and readings.

- They run on the host's agent, on Linux, macOS and Windows, and connect to a server the
  host can reach, normally one on the host itself.
- None of them is set up for you: add the ones you want to the hosts that run the
  server, or to a [monitoring group](/pulsix/user/monitoring/#monitoring-groups).
- They only read. Pulsix never changes anything in a database.
- An agent older than these checks skips them: they show no readings until the agent is
  updated, and the rest of its checks keep running (see [Older
  agents](/pulsix/reference/checks/how-checks-work/#older-agents)).

## Secrets

Where the server is and how to log in is not part of the check. It lives in a
**secret** in the host's `agent.yaml`, and the check names that secret with its
**secret** parameter. The password never leaves the host and is never stored on the
Pulsix server.

- `postgres` and `mysql` need a secret with at least a `user`. For `redis` the secret is
  optional: without one the check reads `127.0.0.1:6379` without logging in.
- A secret name is 1 to 64 characters: letters, digits, `.`, `_` and `-`.
- Unknown fields are refused, so a typo is reported rather than ignored. All values are
  strings.
- The secret is looked up on each host the check runs on. A check bound to a monitoring
  group therefore needs a secret of that name in the `agent.yaml` of every host in it.

Each check's page lists its fields with a short example. The full field table, the
rules for certificate and key files and the statements that create a monitoring user
are in [Secrets for the database
checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks).

## When the server cannot be read

- **The server cannot be reached, logged in to or queried.** The `….up` reading
  (`pg.up`, `mysql.up`, `redis.up`) is **0**, and every other reading of the server shows
  *collection failed* with the [reason](#error-reasons). Per-database, per-schema and
  per-replica readings report nothing in that round. A rule on `….up` raises the alert,
  and the other readings say why.
- **The secret is missing.** A check whose secret is not in the host's `agent.yaml`
  shows *collection failed* on its `….up` reading with, for a secret named `db-main`,
  "secret `db-main` is not defined in agent.yaml", followed in brackets by the reason
  when the whole file was refused. The check on the host page says *Secret db-main is
  not defined in agent.yaml on this host.* This is a configuration error: the reading is
  *unknown*, not 0.
- **A secret field is wrong.** The `….up` reading shows *collection failed* naming the
  field and the problem, never its value: for example "secret field `port` is not a valid
  port", "secret field `user` is required", "secret field `tls_ca` needs `tls` true" or
  "secret field `tls_key` does not match `tls_cert`". This, too, reads *unknown*, not 0.
  A certificate or key file the agent cannot use shows, for example, "secret field
  `sslrootcert` cannot be read" or "secret field `sslrootcert` is not a CA file".
- **One reading cannot be taken.** A server that answers but leaves something out, or a
  monitoring user that may not see something, gives *collection failed* on that reading
  alone; the rest keep reporting. The check pages list these texts. See also [When a
  reading cannot be
  taken](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Error reasons

The reason a server could not be read is always one of a fixed set of texts, prefixed
with the plugin name, for example `postgres: authentication failed (SQLSTATE 28P01)`:

| Reason | Means |
|---|---|
| *connection refused* | Nothing listens at the address and port |
| *timed out* | The server did not answer within the [time limits](#timeouts) |
| *host not found* | The host name in the secret does not resolve |
| *TLS handshake failed* | Encryption could not be set up: a certificate the agent does not trust or with the wrong name, a server without TLS where the secret demands it, or a server that refused the agent's client certificate or wanted one and got none |
| *authentication failed* | The login was refused |
| *permission denied* | The user lacks a privilege the check needs |
| *server error* | The server answered with another error |
| *connection failed* | The connection broke or could not be made for another reason |
| *unexpected server response* | The server's answer could not be read (`mysql` and `redis`) |

Where the server gave an error code, it is added so you can look it up:
`authentication failed (SQLSTATE 28P01)` for PostgreSQL, `permission denied (error 1227)`
for MySQL and MariaDB. Redis gives no codes.

The server's own message is never shown, since it can quote the user name, the host or a
statement. With a fixed text and a code, no credential and no data can leak into Pulsix.
On top of that the agent replaces the value of every secret field with `[secret]` in
anything it sends (see [Secret values never leave the
host](/pulsix/reference/agent-configuration/#secret-values-never-leave-the-host)).

## Timeouts

A round, from connecting to the last answer, is limited to **10 seconds**. Within it:

- `postgres` has the server stop any statement after 5 seconds.
- `mysql` gives each query 5 seconds; the optional schema sizes query is stopped by the
  server itself after 4.5 seconds.
- `redis` has the 10 seconds only.

A server that is too slow reads *timed out*.

## Good to know

- **Rules apply to every key.** A rule on `pg.up` judges every `postgres` check, and
  likewise `mysql` and `redis`. The check form suggests the plugin name as the key, but a
  second server of the same type on one host can use any other key and is judged by the
  same rules (see [Rules and
  keys](/pulsix/reference/checks/how-checks-work/#rules-and-keys)).
- **Watching a server from another host.** Run the agent on a host that can reach the
  database server and point the secret's `host` there. The database server does not
  need an agent of its own. Use a verified TLS connection in that case (`sslmode:
  verify-full` for `postgres`, `tls: true` for `mysql` and `redis`), so the password does
  not cross the network unprotected.
- **One connection per round.** Each round opens one connection, reads, and closes it.
  The connection counts in the server's own connection figures.
- **Checks defined on the host.** A database check can also live in the host's
  `agent.yaml` under `checks:`, next to its secret, so it runs before Pulsix knows the
  host (see [Checks defined on the
  host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host)).

## Related pages

- [PostgreSQL check](/pulsix/reference/checks/postgres/)
- [MySQL check](/pulsix/reference/checks/mysql/)
- [Redis check](/pulsix/reference/checks/redis/)
- [Secrets for the database checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks)
- [Watching databases](/pulsix/user/monitoring/#watching-databases)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
