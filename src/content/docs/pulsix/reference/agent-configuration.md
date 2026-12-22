---
title: Agent configuration
description: How the agent is configured today, and what is still to come.
sidebar:
  order: 1
---

The install script writes the agent's configuration and you rarely need to touch it.
The agent reads its settings from environment variables, which the systemd unit loads
from one file. A second, optional file, `agent.yaml`, holds the secrets and the
commands that checks on that host refer to by name, checks defined on the host itself,
and whether the host probes for others (see [The configuration
file](#the-configuration-file-agentyaml)).

## Files

| What | Path |
|---|---|
| Settings (written by the installer, owner-only) | `/etc/pulsix/agent.env` |
| Service unit | `/etc/systemd/system/pulsix-agent.service` |
| Identity (certificate, key, CA, metadata) | `/etc/pulsix/` |
| Secrets and commands for checks (optional, written by you) | `/etc/pulsix/agent.yaml` |

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `PULSIX_MANAGER_ADDR` | required | The manager as `host:port`, without a scheme |
| `PULSIX_ENROLL_TOKEN` | none | The one-time token. Only used on the first start, while the agent has no identity |
| `PULSIX_AGENT_NAME` | the host name | The name the agent presents, at most 64 characters |
| `PULSIX_MANAGER_SERVER_NAME` | the address host | The name to verify the manager's certificate against, if it differs from the address |
| `PULSIX_DATA_DIR` | `/etc/pulsix` | Where the agent keeps its identity |
| `PULSIX_HEARTBEAT_INTERVAL` | `30s` | How often the agent reports in; limited to 5 seconds to 10 minutes |
| `PULSIX_FACTS_INTERVAL` | `6h` | How often the agent re-collects host facts; limited to 30 minutes to 24 hours |
| `PULSIX_CONFIG_INTERVAL` | `60s` | Safety-net interval for check configuration; limited to 30 seconds to 10 minutes |

Intervals are written as durations such as `30s` or `10m`. A value outside the limits
is moved to the nearest limit.

Restart the service after editing: `systemctl restart pulsix-agent`.

## The configuration file (`agent.yaml`)

`agent.yaml` holds the secrets, such as a database password, the commands that a
check on this host needs, and checks defined on the host itself. You write it yourself on the host; the agent does not create it. It is optional:
without it the agent has no secrets and no commands, and everything else works as before.

### Where it lives

| System | Path |
|---|---|
| Linux | `/etc/pulsix/agent.yaml` |
| macOS | `/Library/Application Support/Pulsix/agent.yaml` |
| Windows | `%ProgramData%\Pulsix\agent.yaml` |

That is `agent.yaml` in the agent's data directory. Start the agent with
`--config <path>` to read another file instead.

### Format

The top-level keys are `secrets`, `commands` (described [below](#commands-your-own-programs)) and `checks` (described [below](#checks-defined-on-the-host)). Each secret has a name and, under it, named fields
with string values:

```yaml
secrets:
  prod-db:
    host: db1.example.com
    port: 5432
    user: pulsix
    password: "correct horse battery staple"
  backup-s3:
    key: AKIA...
```

- Secret names and field names use letters, digits, `_`, `.` and `-`, 1 to 64 characters.
- Every value is a string. An unquoted value is taken as written, so `port: 5432` is the
  text `5432`. Quote a value that has special characters.
- Refused: YAML tags other than `!!str`, anchors and aliases, merge keys, more than one
  document, and empty (`null`) values.
- Limits: the file is at most 1 MiB, holds at most 256 secrets, and each value is at most
  4 KiB.

### Permissions

The file must be protected the same way as `agent.env`. If it is not, the agent refuses
it and uses no secrets from it.

On Linux and macOS the file must be owned by root, and neither its group nor others may
read, write or execute it: no permission bits at all for group and others. A symbolic
link is refused.

```sh
sudo chown root:root /etc/pulsix/agent.yaml
sudo chmod 600 /etc/pulsix/agent.yaml
```

On macOS use `root:wheel` and the macOS path.

On Windows the owner must be SYSTEM or Administrators, and only SYSTEM and
Administrators may have access. In an elevated PowerShell:

```powershell
icacls "$env:ProgramData\Pulsix\agent.yaml" /inheritance:r /grant:r "*S-1-5-18:F" "*S-1-5-32-544:F"
icacls "$env:ProgramData\Pulsix\agent.yaml" /setowner "*S-1-5-32-544"
```

The second line is needed for a file that a user created, because that user is then its
owner.

### Changes take effect by themselves

The agent re-reads the file every minute; you do not restart it. If the file is
broken or too open, the agent drops **all** its secrets, commands and local checks and the host page shows the
error. A syntax error names a line, as in `line 7: not valid YAML (…)`, or a line and column,
as in `line 7, column 3: …`. The line can point at the start of the enclosing block
rather than the exact spot. The message never quotes a value.

### What Pulsix sees

The agent reports to Pulsix the secret names and the state of the file, never the
values; those stay on the host. The host's **Agent** card shows the state:

| Shown | Meaning |
|---|---|
| `agent.yaml: 2 secrets` | The file was read; the names are listed |
| No agent.yaml | There is no file |
| An error | The file was refused; the text says why |
| Unknown | The agent is older than this version, or has not sent a heartbeat since it connected |

### Secret values never leave the host

Before the agent sends anything — check results and their errors, probe results, host
facts — it replaces the value of every secret field with `[secret]`. A database error
that repeats a password therefore reaches Pulsix without it. This happens whether or
not the [status page](#status-page-what-the-agent-collects) is on.

Connection settings are not secret and stay readable: `host`, `port`, `user`,
`username`, `database`, `socket`, `pipe`, `tls`, `tls_server_name`, `sslmode`, the
certificate and key file paths (`tls_ca`, `tls_cert`, `tls_key`, `sslrootcert`,
`sslcert`, `sslkey`) and `basic_auth_user`. Every other field, including any field
name the agent does not know, counts as secret. Values shorter than 4 characters are
not replaced, because they would turn up in nearly every line. A result that would
become too long through the replacement is left out, and the agent log says so.

### Using a secret in a check

A check refers to a secret by name through its `secret` parameter, and the agent hands
the fields to the plugin; the value is not stored in the check. The [database
checks](#secrets-for-the-database-checks) and the [web server
checks](#secrets-for-the-web-server-checks) use it. When the name is not in the file, the
check shows *Secret … is not defined in agent.yaml on this host.* and Pulsix records a
collection error.

:::note
The secrets are plain text, protected by the file's permissions, as comparable
monitoring agents do it. Anyone who is root or administrator on the host can read
them.
:::

### Secrets for the database checks

The `postgres`, `mysql` and `redis` checks read where their server is and how to log in
from a secret. A check's **secret** parameter names it. Unknown fields are refused, so a
typo is reported rather than ignored; a field with a bad value is named in the check's
error, never the value. All values are strings, as everywhere in this file.

| Check | Field | Default | Meaning |
|---|---|---|---|
| `postgres` | `host` | `localhost` | Host name or address (an IPv6 address with or without brackets); a value starting with `/` is the directory of a Unix socket (Linux and macOS) |
| | `port` | `5432` | 1 to 65535 |
| | `user` | required | The login |
| | `password` | empty | |
| | `database` | `postgres` | The database to connect to |
| | `sslmode` | `prefer` | `disable`, `prefer`, `require`, `verify-ca` or `verify-full`. `prefer` encrypts when the server offers it and does not check the certificate; use `verify-full` when the server is not on this host |
| | `sslrootcert` | the system's trusted roots | Absolute path to a CA certificate file, or `system`, for `verify-ca` and `verify-full`. A file the agent cannot read fails the check with "secret field `sslrootcert` cannot be read", and one that holds no certificate with "secret field `sslrootcert` is not a CA file" |
| | `sslcert`, `sslkey` | none | A client certificate and its private key, absolute paths, always together. Not with `sslmode: disable`, and not when `host` is a socket directory. The key must be the first block in its file |
| `mysql` | `host` | `127.0.0.1` | Host name or address; an IPv6 address may be written with or without brackets |
| | `port` | `3306` | 1 to 65535 |
| | `socket` | none | Path of a Unix socket (Linux and macOS); when set, `host` and `port` are not used |
| | `user` | required | The login |
| | `password` | empty | |
| | `pipe` | none | Windows only: the name of a named pipe the server listens on, `MySQL` (the server's default) or `\\.\pipe\MySQL`. Same machine only; not together with `socket`; `host` and `port` are not used. Use `tls: true` with `tls_ca` (see below) |
| | `tls` | `preferred` | `false`, `preferred`, `true` or `skip-verify`. `preferred` neither verifies the server's certificate nor refuses an unencrypted connection: use `true` whenever the server is not on this host. `true` needs a server certificate this host trusts — the system's, or the one in `tls_ca`; MySQL's automatically generated one is self-signed, so use `skip-verify` (encrypted, not verified) or give its CA in `tls_ca` |
| | `tls_ca` | the system's trusted roots | Absolute path to a CA certificate file the server's certificate is checked against. Only with `tls: true` |
| | `tls_server_name` | `host` | The name expected in the server's certificate, when it differs from `host` (an address, a socket or a pipe). Only with `tls: true` |
| | `tls_cert`, `tls_key` | none | A client certificate and its private key, absolute paths, always together. With any `tls` other than `false` |
| `redis` | `host` | `127.0.0.1` | Host name or address; an IPv6 address may be written with or without brackets |
| | `port` | `6379` | 1 to 65535 |
| | `socket` | none | Path of a Unix socket (Linux and macOS) |
| | `user` | none | An ACL user (Redis 6 and newer). Needs `password` |
| | `password` | none | Without one, no login is attempted |
| | `tls` | `false` | `false`, `true` or `skip-verify`. Cannot be combined with `socket`. With `false` the password is sent unencrypted: use `true` or `skip-verify` when the server is not on this host |
| | `tls_ca`, `tls_server_name` | system roots, `host` | As for `mysql`. Only with `tls: true` |
| | `tls_cert`, `tls_key` | none | A client certificate and its private key, absolute paths, always together. With `tls: true` or `skip-verify` |

The `redis` secret is optional, and so is every field of it: a `redis` check without a
secret reads `127.0.0.1:6379` without logging in. `postgres` and `mysql` need a secret
with at least a `user`. `skip-verify` encrypts but accepts any certificate; prefer
`true` (or `verify-full` for PostgreSQL).

**Certificate and key files** follow the same rules in all three checks:

- An absolute path the agent's service account can read, in PEM format, at most 1 MiB.
  The files are read again on every check run, so a renewed certificate is picked up
  without restarting the agent.
- The key must not be protected by a password; convert it once, for example with
  `openssl pkey -in protected.key -out plain.key`. For `mysql` and `redis` a key file
  written by `openssl ecparam -genkey` works as is; for `postgres` the key must be the
  first block, so remove the `EC PARAMETERS` block or convert the key with `openssl pkey`.
- On Linux and macOS the key file must not be readable by other users (`chmod 600`, or
  `640` with the agent in the file's group). On Windows this is not checked: keep key
  files where only administrators and the agent's service account can read them — the
  default permissions of folders such as `C:\ProgramData` let every local user read.
- Errors name the field and the problem, for example "secret field `tls_key` does not
  match `tls_cert`", never the path or the contents.

**A MySQL server on a named pipe** (Windows) needs named pipes switched on in the server
and an agent account allowed to open the pipe. Use `tls: true` with `tls_ca`: while the
server is stopped, any local user could create a pipe with its name, and only a verified
certificate makes the agent refuse such an impostor instead of sending it the password.

One example each:

```yaml
secrets:
  main-postgres:
    host: 127.0.0.1
    user: monitor
    password: "…"
    sslmode: require
  main-mysql:
    host: db1.example.com
    user: monitor
    password: "…"
    tls: true
  mysql-mtls:
    host: db2.example.com
    user: monitor
    password: "…"
    tls: true
    tls_ca: /etc/pulsix/db-ca.pem
    tls_cert: /etc/pulsix/monitor.crt
    tls_key: /etc/pulsix/monitor.key
  cache:
    host: 127.0.0.1
    user: monitor
    password: "…"
```

Create a **monitoring user** on each server, with only what the check needs. Pick your
own password and write it into the secret.

**PostgreSQL**:

```sql
CREATE ROLE monitor LOGIN PASSWORD '…';
GRANT pg_monitor TO monitor;
```

`pg_monitor` lets the role see all connections and read every database's size. A role
without it cannot read the number of connections or the age of the oldest transaction
(other roles' sessions are hidden from it), so `pg.connections`, `pg.connections_pct`
and `pg.oldest_xact_seconds` show *collection failed* with "no privilege to see other
sessions", and it can only read the sizes of databases it may `CONNECT` to; the others
show "no privilege to read the size". If the agent reaches the server through PgBouncer, add
`statement_timeout` to its `ignore_startup_parameters`, because the agent sends that
setting when it connects.

**MySQL 8.0 and newer**:

```sql
CREATE USER 'monitor'@'127.0.0.1' IDENTIFIED BY '…';
GRANT REPLICATION CLIENT ON *.* TO 'monitor'@'127.0.0.1';
```

The agent connects over TCP to `127.0.0.1` by default, and a server that does not
resolve host names (the official container images, many tuned servers) matches
`'monitor'@'localhost'` for socket logins only. Use `'localhost'` together with the
`socket` field, and otherwise the address the server sees the agent coming from (for a
server in a container, the container network's gateway), which is not always
`127.0.0.1`.

**MariaDB** (10.5.9 and newer):

```sql
CREATE USER 'monitor'@'127.0.0.1' IDENTIFIED BY '…';
GRANT REPLICA MONITOR ON *.* TO 'monitor'@'127.0.0.1';
```

(`SLAVE MONITOR` is another name for the same privilege and also works. MariaDB
before 10.5.9 is not supported.) Without it, the check reports the
server as down with "permission denied", because the replication state cannot be read.
Use the address the server sees the agent coming from in the user name, as described
above.

**Redis and Valkey**: a server without an ACL needs no user; set `password` to the
server's `requirepass` and leave `user` out. With ACLs, a user that may only read the
server's status is enough:

```
ACL SETUSER monitor on >… +info +auth
```

### Secrets for the web server checks

The `nginx`, `apache`, `caddy` and `phpfpm` checks need no secret when the status page
is open to the host itself, which is how each check's page sets it up (for example
[nginx](/pulsix/reference/checks/nginx/#switching-on-the-status-page)). When
the page asks for a login (HTTP basic authentication), a secret holds it, and the check's
optional **secret** parameter names the secret:

```yaml
secrets:
  status-login:
    basic_auth_user: pulsix
    basic_auth_password: "correct horse battery staple"
```

| Field | Default | Meaning |
|---|---|---|
| `basic_auth_user` | required | The user name |
| `basic_auth_password` | empty | The password |

The agent sends the login with every request of the check, including every pool of a
`phpfpm` check. Without a secret it sends no login. Unknown fields are refused, as for
the database checks.

A secret written for a database check is refused by these checks on purpose: it has no
`basic_auth_user` and its fields (`host`, `user`, `password`) are not known here, so the
check shows the reason instead of sending a database password as a web login to whatever
address the check names. Use a secret of its own for each kind. Because the login is
sent over plain `http` as it is, use an `https` URL whenever the page is not on the same
host.

## Commands: your own programs

`commands:` in the same file lists programs that [script
checks](/pulsix/reference/checks/script/) may run. A command has a name and a list of
strings: the first is the program as an absolute path, the others are its arguments.

```yaml
commands:
  disk-root:
    - /usr/lib/nagios/plugins/check_disk
    - -w
    - 20%
    - -c
    - 10%
    - -p
    - /
  backup-age:
    - /usr/bin/python3
    - /opt/pulsix/backup_age.py
```

- Names use letters, digits, `_`, `.` and `-`, 1 to 64 characters, like secret names.
- At most 256 commands, 64 entries each, and 4096 bytes per entry. No entry may contain a
  NUL character, and the program path no control characters.
- The agent starts the program directly, without a shell, so write each argument as its
  own entry and do not use pipes or wildcards.
- The file has the same permissions, location and one-minute re-read as the secrets. A file that
  is refused or broken drops the secrets **and** the commands.
- The manager only sends the names of commands to run, and values for the placeholders
  you declare below. Everything else always comes from this file.

### Commands that take values

A command can also be written with `run` and `args`. Then a check may pass a value for
each placeholder you declare, such as a port or a path, and the agent only runs the
command when the value passes your rule:

```yaml
commands:
  tcp-port:
    run: [/usr/lib/nagios/plugins/check_tcp, -H, 127.0.0.1, -p, "{port}"]
    args:
      port: {min: 1, max: 65535}
  app-log:
    run: [/opt/pulsix/log_errors.sh, "{file}"]
    args:
      file: {pattern: "/var/log/myapp/[a-z0-9._-]+", default: /var/log/myapp/app.log}
  mode:
    run: [/opt/pulsix/check_mode, "{mode}"]
    args:
      mode: {values: [fast, full]}
```

- `{name}` stands for a whole argument only; it cannot be part of an argument or the
  program. The list form above keeps passing everything literally, `{…}` included.
- Every placeholder has exactly one rule: `pattern` (the whole value must match),
  `min` and `max` (a whole number in that range) or `values` (a fixed list). `default`
  is used when a check passes no value; without one, a missing value stops the run.
- Values are plain ASCII (letters, digits, punctuation, spaces) unless the rule sets
  `unicode: true`. Invisible characters (soft hyphens, direction overrides, zero-width
  characters, line separators) are never accepted. **On Windows, `unicode: true` can let
  a program that reads its command line in the system's legacy code page see different
  characters** — a fullwidth quote as `"`, a soft hyphen as `-` — so use it only for
  programs known to read Unicode.
- A value starting with `-` (on Windows also `/`) is refused unless the rule sets
  `allow_leading_dash: true`, so a value cannot turn into an option. A value with a `..`
  path step is refused unless the rule sets `allow_dotdot: true`.
- Values for batch files (`.bat`, `.cmd`) may not contain `" % ^ & | < > ! ( ) , ; =`,
  and may not end in `\` when they contain a space (`C:\Program Files\App\`): Windows
  would hand such a value to the batch file with the backslash doubled. Drop the trailing
  backslash, which a folder path does not need. The same holds for an argument you write
  yourself in `run:`: it is not refused, but reaches a batch file with its trailing
  backslash doubled. On Windows the program path may not contain `:` after the drive
  letter.
- In a batch file, read a value with `%~1` rather than `%1`: a value that contains a
  space arrives in quotes, and `%~1` removes them. Start the batch file directly in
  `run:`, not through `cmd.exe /c` with a quoted path, which breaks on a value that
  contains a space.
- A value that is an absolute path has to pass the same safety check as a path written
  in this file.
- A mistake in `args:` makes the agent refuse the whole file, like any other mistake.

:::caution
A value reaches the program as one argument, exactly as written and never through a
shell. But a program that runs its arguments as code turns the value into code: `sh -c`,
`bash -c`, PowerShell `-Command`, `cmd /c`, `ssh`, or any tool that evaluates its input.
Use only a `values` list or a very tight pattern there, and keep the value out of the
script text: for PowerShell use `-File script.ps1 "{value}"`, for a shell
`sh -c '… "$1"' sh "{value}"`.

A pattern that admits any absolute path lets everyone who may edit checks point the
command at any file the program can read, and the agent inspects that path before every
run, which can trigger an automount (for example under `/net/`). Keep path patterns
under a fixed directory, as in `app-log` above.
:::

An agent older than this version refuses the whole file when a command uses `run` and
`args`; update the agent first.

An agent older than this version refuses the whole file when it contains `commands:`, and
the host then loses its secrets too. Update the agent before you add the key. The programs
themselves have to pass a safety check, described under [Which programs are
allowed](/pulsix/reference/checks/script/#which-programs-are-allowed).

## Checks: defined on the host

`checks:` in the same file defines checks that belong to this host alone: a [script
check](/pulsix/reference/checks/script/) whose command only this host has, a database check
you want running before Pulsix knows the host, or a check that whoever provisions the machine
drops in with the file. The agent runs them next to the checks Pulsix sends.

```yaml
commands:
  backup_age: ["/usr/local/lib/pulsix/backup-age.sh"]
checks:
  local-backup:
    plugin: script
    interval_seconds: 300
    params:
      commands: [backup_age]
      format: json
  local-pg:
    plugin: postgres
    params:
      secret: pg_main
```

Each entry is a check key and a mapping:

| Field | Meaning |
|---|---|
| `plugin` | Required. The [check plugin](/pulsix/reference/checks/) to run. Plugins that Pulsix runs itself, such as the web and port probes, cannot be used here. |
| `interval_seconds` | Optional, a whole number from 10 to 86400. Default 60. |
| `params` | Optional. The plugin's parameters, as the check dialog would take them. Without it the check has none. |

- The key must start with `local-` and may use lowercase letters, digits and `-`, up to 63
  characters in all (for example `local-backup`). Pulsix refuses new check definitions whose key starts with `local-`, so
  a local key never collides with one of the organization's; existing definitions keep their
  key.
- Parameter names follow the same pattern as secret names. A parameter value is a single
  value or a list of single values, never a mapping.
- A plain value is typed the way YAML types it: `port: 5432` is a number, `true` and `false`
  are booleans, and anything else is text. **Quote a value to force text**, for example
  `"5432"` or `"true"`, or write `!!str 5432`. Numbers are written in plain decimal: no
  leading zeros, no underscores, no `0x`, `0b` or `0o` forms, and no `.inf` or `.nan`.
- The parameters are checked against the same rules as a check made in Pulsix, so a
  missing or unknown parameter is refused with the plugin's own message. Secrets and commands
  are looked up in this same file.

### What a mistake costs

There are two levels:

- **The whole file is refused** when it is not valid in the first place: a syntax error, a
  tag other than `!!str`, an anchor, a duplicate key, an empty value, or the wrong kind of
  node (`checks:`, an entry or `params:` that is not a mapping, or a parameter value that is
  a mapping). As with every other key, the agent then has no secrets, no commands and no local checks. An empty
  `checks:` means no checks; an empty `params:` is a refusal.
- **One entry is refused** for everything about what it says: a key without the `local-`
  prefix, a field other than the three, an unknown plugin, an interval out of range,
  parameters the plugin does not accept, a number that is not plain decimal or not finite, a value containing a NUL character.
  The other entries keep running. The refusal names the entry's line.

Limits: at most 32 checks (the ones after the 32nd in key order are refused) and 2048 bytes
of parameters per check.

### When it takes effect

The agent looks at the file every 30 seconds and reads it again at most once a minute, so
an edit applies within about a minute and you do not restart the agent. Local checks start when the agent starts, without waiting
for Pulsix, and keep working and following edits while Pulsix cannot be reached. A refused
file stops them, just as it drops the secrets.

### Same key as a check from Pulsix

If a check from Pulsix that is switched on has the same key, the agent does not run the
local one; the check from Pulsix wins. The agent reports the problem `check "<key>": a check
from the manager has the same key`, and the local check starts when the check from Pulsix goes
away. A disabled definition with that key does not hide it.

### What Pulsix sees

The agent reports the checks it runs and its problems, at most 32 of them. The host's
**Agent** card lists the problems under **Problems with local checks**, and the host's
[Checks](/pulsix/user/monitoring/#local-checks) section shows the checks themselves. Pulsix
checks what it is told again and keeps at most 32 checks per host. A check the agent runs
but this Pulsix server does not accept, usually because the agent is newer than the server
(a plugin or parameter the server does not know yet), is listed there too, after the
agent's own problems, as `<key>: ignored by the server (<reason>)`, for example
`local-new: ignored by the server (an unknown plugin)`. Its values are stored but
not shown or judged until the server is updated. It never shows a
parameter value on the Agent card. A host that is not monitored still has its values stored,
but they are neither judged nor shown.

An agent older than this version refuses the whole file when it contains `checks:`, and the
host then loses its secrets and commands too. **Update the agent before adding `checks:`.**
With an older Pulsix server, local checks run and their values are stored, but nothing is
shown or judged until the server is updated.

## Probes: probing for other hosts

An agent in a monitoring group can be a [vantage
point](/pulsix/reference/checks/vantage-points/) and probe other hosts' checks.
The `probes:` section lets the host's owner turn that off or narrow it:

```yaml
probes:
  enabled: true
  deny_cidrs:
    - 10.20.0.0/16
    - fd00::/8
    - 192.0.2.7/32
```

- **`enabled`** (default `true`): `false` means this host never probes other hosts for
  Pulsix. Pulsix stops picking it as a vantage point within about a minute, and the
  host's *Agent* card shows *Probes other hosts: No*.
- **`deny_cidrs`**, up to 256 address ranges: probes from this host never connect to
  them — including the addresses a name resolves to and the targets of redirects. An
  IPv6 address that carries an IPv4 address (such as `64:ff9b::…`) is judged by that
  IPv4 address. The list comes on top of what an agent always refuses (its own loopback,
  link-local and cloud metadata addresses).
- A target refused by the list shows *target address not allowed by the agent's local
  policy* for this vantage point, which counts as having no result: it never makes the
  check down on its own. The list itself is not sent to Pulsix, but whoever can assign
  checks to this host can tell from that text which targets it refuses.
- The host's own DNS resolver, and the content of DNS answers, are outside the list.
- A mistake in the section makes the agent refuse the whole file, as with the other
  sections; while the file is refused, the agent does not probe other hosts.

An agent older than this version refuses the whole file once it contains `probes:`, and
the host loses its secrets, commands and local checks. **Update the agent before adding
`probes:`.** To keep a host out of just one check, leave it out of that check's
monitoring groups instead.

## Status page: what the agent collects

The agent can show, on the host itself, a read-only page with everything it does and
sends: for support when something is wrong, and for anyone who wants to know what the
agent collects. It is **off** by default, and only the host's own `agent.yaml` turns it
on — never Pulsix.

```yaml
status_page:
  listen: "127.0.0.1:8742"
```

Then open `http://127.0.0.1:8742/` on the host, or through an SSH tunnel. Without a
token the page answers only when it is opened as `localhost`, `127.0.0.1` or `[::1]`.

To reach it from other machines, give a network address and a token of at least 32
characters:

```yaml
status_page:
  listen: "0.0.0.0:8742"
  token: "a-long-random-string-of-at-least-32-characters"
  tls_cert: /etc/pulsix/status.crt   # optional, together with tls_key
  tls_key:  /etc/pulsix/status.key
```

- On a network address the page is served over **HTTPS** only. Without `tls_cert` and
  `tls_key` the agent creates its own certificate once and keeps it in its data
  directory (`status-page.crt`, `status-page.key`), so the browser warns once; it
  renews it before it expires. Delete both files to get a new one.
- Sign in with the token through the page's form, or send it as
  `Authorization: Bearer <token>`, for example for `/status.json`. A sign-in lasts
  12 hours; changing the token signs everyone out. Five wrong tokens in a minute block
  that address for the rest of the minute.
- A token set on a loopback address is required there as well.
- Choose a port above 1024 and open it in the host's firewall (Windows Defender
  Firewall, firewalld, ufw or pf). The page works the same on Linux, Windows and macOS.
- Changes apply within about a minute, without a restart. A mistake in the section
  keeps only the page off; everything else in `agent.yaml` still applies, and the agent
  log says what is wrong.

The page refreshes every 10 seconds, is in German or English following the browser, and
offers the same data as JSON at `/status.json`. It shows:

- the agent's version, system and start time;
- the server it reports to, whether it is connected, since when, its last contact and
  last heartbeat;
- its identity: the organization and host as Pulsix names them (only their IDs with an
  older Pulsix server), and when its certificate expires and is renewed;
- every check with its interval, last run and the values exactly as last sent, errors
  included;
- the host facts and the last heartbeat as sent;
- the checks it probes for other hosts, with their target addresses and last results,
  and the address ranges it never reaches;
- that the agent itself never runs playbooks or remote commands — Pulsix manages a
  server over SSH, separately from the agent;
- the commands script checks may run, the state of `agent.yaml` and the secret names,
  never their values;
- results waiting to be sent, and the last 100 lines of the agent log, with secret
  values replaced.

One difference from what Pulsix receives: the page also hides secret values typed
directly into a local check's parameters.

The page changes nothing: it has no buttons that act on the agent. The host's *Agent*
card shows *Status page: Off*, *On, local only*, *On, network* or *Failed* (the section
was refused or the page could not start; the agent log says why). Address, port and
token are never shown in Pulsix.

An agent older than this version refuses the whole file once it contains
`status_page:`. **Update the agent before adding `status_page:`.**

## Certificates

Certificates are renewed automatically at two thirds of their lifetime. Revoke a
host's agent from the Agents page (*Revoke…*); its certificate is then refused at
once and the host stops being monitored.
