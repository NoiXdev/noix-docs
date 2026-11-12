---
title: Check plugins
description: The check plugins that exist today, their parameters and the readings they produce — and the ones still to come.
sidebar:
  order: 2
---

A **plugin** is the code behind a check: what it measures and what it reports. You do
not install plugins — every agent carries the ones that run on a host, the Pulsix
server carries the ones that check a host from outside, and a [check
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
| `service` | each service | `service.state`, one of `active`, `inactive`, `failed`, `activating`, or `unknown` — which covers both a name the host does not know and one in any other state, a unit shutting down included | **units** — the names to watch, one per line: systemd units on Linux, service names on Windows, launchd labels on macOS. Required |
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

The six plugins run on Linux, macOS and Windows. They discover what each system has,
so the checks every organization starts with apply to a Mac or a Windows host without
change. Differences:

- **Windows:** `cpu` reports `cpu.used_pct` but no load averages (`cpu.load1`,
  `cpu.load5`, `cpu.load15`), and `disk` reports no inode usage
  (`disk.inodes_used_pct`). A rule on a reading a system does not report simply has
  nothing to judge there.
- **macOS:** `disk` reports `/`, `/System/Volumes/Data` and the volumes mounted under
  `/Volumes`.

#### The service check

What a **units** entry means depends on the host's system:

| System | Name to write | Example |
|---|---|---|
| Linux | systemd unit | `sshd`, `nginx.service` |
| Windows | the service's *service name*, not its display name; capital letters do not matter | `wuauserv`, `W3SVC` |
| macOS | launchd label of a system-wide service, exactly as `launchctl list` prints it | `com.openssh.sshd`, `org.nginx.nginx` |

On Windows, find the service name with `Get-Service | Select-Object Name, DisplayName`.
Per-user launchd services on macOS are not covered.

The reading is the same word everywhere:

| `service.state` | Windows | macOS |
|---|---|---|
| `active` | running | has a process |
| `activating` | start or continue pending | never reported |
| `inactive` | stopped, and its last exit code was 0, or the service has not run since boot | loaded, not running, last exit status 0 |
| `failed` | stopped with any other exit code | loaded, not running, last exit status not 0 |
| `unknown` | stop or pause pending, paused, or no such service | no such label loaded |

Windows has no failed state of its own; Pulsix reads a stopped service whose last exit
code is an error as `failed`, so a rule on it looks the same as on Linux.

The check every organization starts with watches `sshd`. On Windows that is the real
service name of the OpenSSH server, and it reads `unknown` where that is not installed;
on macOS the label is `com.openssh.sshd`, so `sshd` reads `unknown`. No starter rule
judges `service.state`, so this raises no alert; it only shows as an unknown item. To
watch the right name, add a `service` check under the same key to a monitoring group
for `os:darwin` or `os:windows` hosts — it overrides the organization-wide one for those
hosts. See [Monitoring groups](/pulsix/user/monitoring/#monitoring-groups).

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

## Checks from the Pulsix server

These five do not run on the host: the Pulsix server itself connects to the host, the
way a visitor would, and reports what it saw. They need no agent, so they also watch a
switch, an appliance or a website — any host with **monitored** switched on and an
**address**. A host that has an agent gets them as well, next to its agent's checks.

They are check definitions like any other: bound to the organization, a monitoring
group or a host, with an interval, and their readings go through the same
[rules](/pulsix/user/rules-and-states/), alerts and graphs.

**The target** is the host's address. In the parameters `url` and `name`, the text
`{address}` is replaced with it, so one definition bound to a whole group checks every
host in it — `https://{address}/health`, say. A host without an address shows
*collection failed* with "host has no address".

| Plugin | Readings | Parameters |
|---|---|---|
| `icmp` | `icmp.up` (1 when at least one reply came back, else 0), `icmp.loss_pct` (0–100), `icmp.rtt_ms` (average round trip, only when up) | **count** — pings per check, 1–10, default 3. **timeout_s** — 1–30, default 5 |
| `tcp` | `tcp.up`, `tcp.connect_ms` (only when up), `tcp.banner_match` (1 or 0, only with **expect** and when up) | **port** — required. **send** — text written after connecting; in the form, write `\r\n` for a line break, `\t` for a tab and `\\` for a backslash. **expect** — text looked for in what the service sends first (its first 4 KiB). **timeout_s** — 1–30, default 5 |
| `http` | `http.up` (1 when a response came back), `http.status_code`, `http.response_ms` (until the end of the body), `http.body_match` (1 or 0, only with **body_contains** and when up) | **url** — required, `http://` or `https://`, may contain `{address}`, no user name or password in it. **method** — `GET` (default) or `HEAD`. **follow_redirects** — on by default, at most 10. **verify_tls** — on by default. **body_contains** — text looked for in the first 1 MiB of the body. **timeout_s** — 1–60, default 10 |
| `tls` | `tls.up` (1 when the TLS handshake completed), `tls.handshake_ms` (the handshake alone, without connecting), `tls.cert_valid` (1 when the certificate chain is trusted and matches the name, else 0), `tls.cert_expiry_days` (days until the certificate expires, negative once it has) | **port** — default 443. **server_name** — the name the certificate must match, default the address. **timeout_s** — 1–30, default 10 |
| `dns` | `dns.up` (1 when the name resolved to at least one record), `dns.resolve_ms`, `dns.answer_match` (1 or 0, only with **expect** and when up) | **name** — default `{address}`. **type** — `A` (default), `AAAA`, `CNAME`, `MX`, `TXT` or `NS`. **server** — the DNS server to ask, as an address with an optional port; default the Pulsix server's own resolver. **expect** — an answer that must be among the records, compared without regard to case or a trailing dot. **timeout_s** — 1–30, default 5 |

Things to know about them:

- **Down is a reading, not a gap.** A refused connection, a timeout or no reply reports
  `….up = 0`, so a rule on it raises an alert. The reason is not stored; the readings
  that only exist when up are simply absent.
- **`tls` and `http` judge a certificate differently.** `tls` reports a certificate it
  does not trust as up, with `tls.cert_valid` 0 — it is there to watch the certificate.
  `http` with **verify_tls** on refuses such a certificate, which reads `http.up = 0`;
  switch it off to check a service with a certificate of its own.
- **Alert rules follow the check's key.** A rule on `http.up` applies to the check
  whose key is `http`, and likewise for the other four — the forms suggest the plugin
  name as the key for that reason. A second `http` check on the same host under
  another key is measured but gets no alert rule yet.
- **Some addresses are never checked.** The Pulsix server refuses to connect to
  itself (loopback), to link-local and cloud metadata addresses, and to every network
  your administrator has excluded; such a check shows *collection failed* with "target
  address not allowed". Private networks are allowed — watching your own network is
  the point. See [`PULSIX_PROBE_DENY_CIDRS`](/pulsix/admin/configuration/environment-variables/).
- **`icmp` needs permission to ping.** The Pulsix server pings without special
  privileges, which Linux allows only to the groups listed in
  `net.ipv4.ping_group_range`. The standard container setup allows it; where it is
  not allowed, `icmp` shows *collection failed* naming that setting.
- **One vantage point for now.** Every check of this kind runs from the Pulsix server,
  so "the site is down" and "the server's line to it is down" look the same. Checking
  from several places at once is planned.
- **Nothing is set up for you.** New organizations get no checks of this kind; add the
  ones you want.

## Planned

None of the following exists yet. It is listed so you can see where checks are going,
and so a plugin you are waiting for is not a surprise.

**On the host:** `inodes` as its own check, `process` by name
or pattern, `heartbeat`, `smart` for disk health and temperature, `docker` per
container, `postgres`, `mysql` and `redis`, `nginx`, `apache` and `phpfpm`, and
`script` for a command of your own (classic exit-code-plus-performance-data output, or
a JSON document).

**From outside the host:** `snmp`; `http` with request headers, authentication and
reading a value out of a JSON answer; and running these checks from several places at
once — from workers and agents in other networks as well as the Pulsix server — with a
choice of whether one, most or all of them must see a failure.

Rules now exist (see [Rules and states](/pulsix/user/rules-and-states/)), and every
new organization starts with a starter rule set covering `cpu`, `memory` and `disk` —
but that set is seeded, editable rows, not a default built into the plugin itself.
`service.state` has none on purpose. A future plugin shipping its own starter rule
the same way is planned but not a feature of the plugin mechanism today.
