---
title: Service check
description: The service check reports the state of the services you name, on Linux, macOS and Windows.
sidebar:
  label: Service
  order: 15
---

The service check reports the state of each service you name: a systemd unit on Linux, a
Windows service, or a launchd service on macOS. Its plugin is `service`, and it runs on the
host's own agent. Every new organization starts with it, checking `sshd` every 60
seconds. In the check form's plugin picker it is called *Service units*.

## When to use it

- To raise an alert when a service that matters to you has failed or stopped: a web
  server, a database, a backup timer.
- To see at a glance which of a host's services are running.

The check only reads the state. It does not start, stop or restart anything, and it does
not test whether the service answers; for that, use a check such as
[HTTP](/pulsix/reference/checks/http/) or [TCP](/pulsix/reference/checks/tcp/).

## Platforms

| System | What a name means | Asked |
|---|---|---|
| Linux | a systemd unit | systemd, one name after the other |
| Windows | a service's *service name* | the service manager, one name after the other, with read-only access |
| macOS | the launchd label of a system-wide service | `launchctl list`, once for all names of the check |

Per-user launchd services on macOS are not covered. Nothing needs to be installed. On
other systems every name shows *collection failed* with "service checks are not
supported on this platform".

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `units` | Units (one per line) | list (one entry per line in the form) | none, required | at least one name; no entry may be empty or only spaces |

There is no "every service" setting: name the services you want to watch.

### Writing the names

What a **units** entry means depends on the host's system:

| System | Name to write | Example |
|---|---|---|
| Linux | the systemd unit's name; for a service the `.service` suffix can be left out | `nginx`, `sshd`, `backup.timer` |
| Windows | the service's *service name*, not its display name; capital letters do not matter | `wuauserv`, `W3SVC`, `sshd` |
| macOS | the launchd label of a system-wide service, exactly as `sudo launchctl list` prints it | `com.openssh.sshd`, `org.nginx.nginx` |

- **Linux:** a name without a suffix is read as a service, so `nginx` means
  `nginx.service`. A unit of another type keeps its suffix (`backup.timer`, `data.mount`,
  …). An alias works too: it reports the unit it points to, under the name as you wrote it.
  `systemctl show -p Id <name>` shows which unit a name points to. A name listed twice in
  **units** is reported once.
- **Windows:** find the service name with `Get-Service | Select-Object Name, DisplayName`.
- **macOS:** the agent runs as root, so it sees the system-wide services that `sudo
  launchctl list` shows.

Each name is also the item its reading is reported under, written as in the check.

### In the web interface

To watch nginx and PostgreSQL on a group of web servers, add a check:

- **Plugin:** *Service units*
- **Key:** `service-web`
- **Units:**
  ```
  nginx.service
  postgresql.service
  ```
- **Interval (seconds):** `60`
- **Binds to:** the group

With a key of its own, it runs next to the `service` check every organization starts with.
Give it the key `service` and it replaces that check on the group's hosts, so list
`sshd` as well if you still want it watched.

### In agent.yaml

```yaml
checks:
  local-services:
    plugin: service
    interval_seconds: 60
    params:
      units:
        - nginx.service
        - postgresql.service
```

`units` is required here too. The rules for checks on the host are in [Agent
configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `service.state` | each name in **units** (item = the name as written) | word: `active`, `inactive`, `failed`, `activating` or `unknown` | The service's state |

The reading is a word, so it has no graph; a rule compares it against a set of words.
The words mean the same on every system:

| `service.state` | Linux (systemd) | Windows | macOS (launchd) |
|---|---|---|---|
| `active` | active | running | has a process |
| `activating` | activating | start or continue pending | never reported |
| `inactive` | inactive | stopped, and its last exit code was 0, or it has not run since the system started | loaded, not running, last exit status 0 |
| `failed` | failed | stopped with any other exit code | loaded, not running, any other last exit status |
| `unknown` | no such unit, a name systemd does not take, or any other state (shutting down included) | stop or pause pending, paused, or no such service | no such label loaded |

Windows has no failed state of its own. Pulsix reads a stopped service whose last exit
code is an error as `failed`, so a rule on it looks the same as on Linux.

Each name is also a discovered item, which can be ignored without stopping its reading;
see [Items and decisions](/pulsix/user/items/).

## The check every organization starts with

The `service` check every new organization gets watches `sshd` on all hosts. On Windows,
`sshd` is the service name of the OpenSSH server and reads `unknown` where that is not
installed. On macOS the label is `com.openssh.sshd`, and on Linux `sshd`
reads the state of the SSH server: `sshd.service` on Red Hat-style systems, and on Debian
and Ubuntu the `ssh.service` that `sshd.service` points to. It reads `unknown` only where
no SSH server is installed or that alias does not exist on the host.

No starter rule judges `service.state`, so this raises no alert; it only shows as an
item with its state. To watch the right name, edit the check's **Units**, or add
a `service` check under the same key to a [monitoring
group](/pulsix/user/monitoring/#monitoring-groups) whose selector picks one system, such
as `os = linux`, `os = darwin` or `os = windows`: it overrides the organization-wide one
for those hosts.

## Default rules

No default rules, on purpose: a rule on the starting `sshd` check would raise an alert on
every host where that name does not exist. Add rules for the services that matter to you:

| Condition | Severity | Meaning |
|---|---|---|
| `service.state in ("failed")` | crit | The service has failed |
| `service.state in ("failed", "inactive")` | warn | The service is not running |
| `service.state in ("unknown")` | warn | The name is not known on the host, or the service is in an unusual state |

A clear value is not offered on a word reading.

## Errors

When the service manager cannot be asked, every name in the check shows *collection
failed* with the same reason, because a failure on any name fails the whole check:

| System | Reason starts with | What to do |
|---|---|---|
| Linux | `service: connect to systemd:` or `service: unit <name>.service: list units:` | Check that the host runs systemd and that the agent can reach its system bus |
| macOS | `service: launchctl list:` | Check that `/bin/launchctl list` works on the host |
| macOS | `service: launchctl at /bin/launchctl is not safe to run as root` | The agent runs a program as root only when nobody but root can change it or a folder on its way; repair their ownership and permissions |
| Windows | `service: open service manager:` | The agent may not connect to the service manager |

On Windows each name is asked on its own, so only the affected name shows `service: open
service "<name>": …` or `service: query service "<name>": …`; a name the host does not
have reads `unknown`, not an error. See [When a reading cannot be
taken](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**A failed web server is critical.** A check on the web server group with **Units**
`nginx.service`, and a form rule on `service.state` *in* `failed`, severity *crit*.

**A backup timer that should always be waiting.** A timer unit that is active is waiting
for its next run. Add `backup.timer` to **Units** and a rule `service.state in
("inactive", "failed")`, severity *warn*, to learn when it was stopped.

## Related pages

- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Monitoring groups](/pulsix/user/monitoring/#monitoring-groups)
- [Items and decisions](/pulsix/user/items/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Script check](/pulsix/reference/checks/script/), for checks a service state cannot answer
