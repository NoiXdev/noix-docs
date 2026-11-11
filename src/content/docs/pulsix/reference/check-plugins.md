---
title: Check plugins
description: The check plugins that exist today, their parameters and the readings they produce — and the ones still to come.
sidebar:
  order: 2
---

A **plugin** is the code behind a check: what it measures and what it reports. You do
not install plugins — every agent binary carries the ones it supports, and a [check
definition](/pulsix/user/monitoring/#changing-what-is-measured) says which one runs,
with which parameters, how often, and on which hosts.

## Available today

These six run on the host's own agent. They report readings and nothing else — no
state, no severity, no verdict of their own. [Rules](/pulsix/user/rules-and-states/)
are what turn a reading into *ok*, *warn*, *crit* or *unknown*; a plugin only ever
produces the number or word underneath.

| Plugin | Reported per | Readings | Parameters |
|---|---|---|---|
| `cpu` | the host | `cpu.load1`, `cpu.load5`, `cpu.load15`, `cpu.used_pct` | none |
| `memory` | the host | `mem.used_pct`, `mem.available_bytes`, `swap.used_pct` | none |
| `disk` | each mount | `disk.used_pct`, `disk.free_bytes`, `disk.inodes_used_pct` | **mounts** — a list of mount points, one per line. Empty means every real filesystem the host has mounted; temporary and virtual filesystems are left out, and so is a mount point longer than 512 characters or containing a tab, line break or other control character |
| `service` | each unit | `service.state`, one of `active`, `inactive`, `failed`, `activating`, or `unknown` — which covers both a unit the host does not know and one in any other state, a unit shutting down included | **units** — the unit names to watch, one per line. Required |
| `network` | each interface | `net.rx_bytes_per_s`, `net.tx_bytes_per_s` (received and sent bytes per second), `net.rx_errors_per_s`, `net.tx_errors_per_s`, `net.rx_drops_per_s`, `net.tx_drops_per_s` | **interfaces** — a list of interface names, one per line. Empty means every interface that is up, without the loopback interface and the virtual interfaces containers, bridges and tunnels create (names starting with `veth`, `docker`, `br-`, `virbr`, `cni`, `flannel`, `cali`, `vxlan`, `kube-`, `tun`, `tap`, `vnet`, `podman`, `lxcbr` or `lxdbr`). A listed interface is reported even if it is one of those; one the host does not have shows *collection failed* |
| `uptime` | the host | `uptime.seconds`, the time since the host started | none |

Every check also has an **interval** (10 seconds to 24 hours) and can be switched off
without being deleted.

Two things to know about the readings:

- A reading is either a **number** or a **word**. Numbers have graphs; `service.state`
  does not, because there is no line to draw through `active` and `failed`.
- A plugin that cannot measure one thing still reports the rest. A disk that has
  disappeared shows *collection failed* for its own mount while every other mount
  keeps reporting; the `service` plugin asks the host about all its units in one go,
  so if that one question fails, every unit in the check reports the failure.
- `network` reports rates: the change since the check's own previous reading of the
  same interface, divided by the time in between, whatever the check's interval. So
  an interface reports nothing on the first reading after the check starts, the agent
  restarts or the check is edited, after its counters were reset (an interface
  re-created), or when it was down or missing at the previous reading — the next
  reading after that reports again. Several `network` checks watching the same
  interface each measure over their own interval.
- Every mount, unit and interface a check reports is also tracked as a discovered item, which
  can be ignored without stopping its readings — see [Items and
  decisions](/pulsix/user/items/).

### Platforms

The six plugins run on Linux. `service` reads the host's own service manager, which
means systemd today — an agent on another platform answers "not supported on this
platform" for every unit rather than guessing. Windows and macOS agents are a later
release; see [Agents](/pulsix/user/agents/).

### Limits on what an agent reports

Pulsix bounds the text an agent reports, so one host cannot fill the database with it:

- A **word** reading, such as `service.state`, is at most 512 bytes. An agent that
  reports a longer one has the whole batch of results refused. The built-in plugins
  report short fixed words and never get near it.
- An **error text** — the reason a collection failed — is cut at 2048 bytes, on a
  character boundary. The failure itself is still recorded.
- An agent that sends results faster than a host can legitimately produce them is
  slowed down: the manager accepts them later, nothing is dropped. A single message
  of more than 1000 readings is refused.

## Planned

None of the following exists yet. It is listed so you can see where checks are going,
and so a plugin you are waiting for is not a surprise.

**On the host:** `inodes` as its own check, `process` by name
or pattern, `heartbeat`, `smart` for disk health and temperature, `docker` per
container, `postgres`, `mysql` and `redis`, `nginx`, `apache` and `phpfpm`, and
`script` for a command of your own (classic exit-code-plus-performance-data output, or
a JSON document).

**From a vantage point instead of on the host:** `icmp`, `tcp` (with an optional
banner match), `http` with assertions on status, response time, body, headers and
certificate, `tls`, `dns` and `snmp`. These are the ones that can watch something with
no agent on it at all; see [Web and port
monitoring](/pulsix/user/monitoring/#web-and-port-monitoring).

Rules now exist (see [Rules and states](/pulsix/user/rules-and-states/)), and every
new organization starts with a starter rule set covering `cpu`, `memory` and `disk` —
but that set is seeded, editable rows, not a default built into the plugin itself.
`service.state` has none on purpose. A future plugin shipping its own starter rule
the same way is planned but not a feature of the plugin mechanism today.
