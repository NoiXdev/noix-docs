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

These ten run on the host's own agent. They report readings and nothing else — no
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
| `docker` | each container, and the host for the two counts | `docker.state`, `docker.health`, `docker.restart_count`, `docker.exit_code`, and for the host `docker.containers_running` and `docker.containers_total` — see [The docker check](#the-docker-check) | **selection**, **label** and **socket**, all optional |
| `temperature` | each sensor, and the host for the count | `temp.celsius`, and where the sensor reports them `temp.high_celsius` and `temp.critical_celsius`; for the host `temp.sensors` — see [The hardware checks](#the-hardware-checks) | **sensors** — sensor names, one per line; empty means every sensor |
| `smart` | each disk, and the host for the count | `smart.passed`, `smart.temperature_celsius`, `smart.power_on_hours`, `smart.reallocated_sectors`, `smart.pending_sectors`, `smart.offline_uncorrectable`, `smart.nvme_percentage_used`, `smart.nvme_available_spare_pct`, `smart.nvme_media_errors`, and for the host `smart.devices` | **devices** — device paths such as `/dev/sda`, one per line; empty means every disk smartctl finds. Needs smartmontools |
| `raid` | each array, and the host for the count | `raid.state`, `raid.devices_total`, `raid.devices_active`, `raid.devices_failed`, `raid.sync_pct`, and for the host `raid.arrays` | **arrays** — array names such as `md0`, one per line; empty means every array. Linux software RAID only |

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

The six plugins every organization starts with run on Linux, macOS and Windows. They
discover what each system has, so those checks apply to a Mac or a Windows host
without change. Differences:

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

### The docker check

The `docker` check reports the state of the containers on a host, so a rule can raise an
alert when one stops, keeps restarting or turns unhealthy. It reads the local Docker
engine, which means Docker Engine on Linux, Docker Desktop on macOS and Windows, or
Docker Engine on Windows Server. Podman's Docker-compatible socket should also work,
though that has not been tested; point **socket** at it (for rootful Podman usually
`/run/podman/podman.sock`). It only reads: Pulsix never starts, stops or restarts a
container. The check is **not** set up
for new organizations, because most hosts do not run Docker — add it to the hosts or
[monitoring groups](/pulsix/user/monitoring/#monitoring-groups) that need it. Each
watched container is one item, named as Docker names it (without the leading slash).

| Parameter | Values | Default |
|---|---|---|
| **selection** | **All containers** (`all`) or **Only labeled containers** (`labeled`) | all |
| **label** | A label key, or `key=value` | `pulsix.monitor=true` |
| **socket** | An absolute path to the engine's socket, or `npipe:////./pipe/` followed by a pipe name on Windows | Linux and macOS `/var/run/docker.sock`; Windows `npipe:////./pipe/docker_engine` |

The label is a key of at most 255 characters made of letters, digits and `.`, `_`, `/` and
`-`, optionally followed by `=` and a value of at most 255 bytes. How it is used depends on
the selection:

- **All containers** watches every container the engine knows, running or not — a
  container that has exited is exactly what this check is for. A container whose label
  with the label's key (by default `pulsix.monitor`) is set to `false`, in any
  capitalization, is left out. Only the key counts here, so the value part of the label
  is ignored.
- **Only labeled containers** watches the containers that match the whole label: with
  `key=value` the value must be exactly that; with a bare `key` any value matches.

| Reading | Reported per | Meaning |
|---|---|---|
| `docker.state` | container | `created`, `running`, `paused`, `restarting`, `removing`, `exited` or `dead` |
| `docker.health` | container | `healthy`, `unhealthy`, `starting`, or `none` when the container has no health check |
| `docker.restart_count` | container | How many times the engine has restarted the container |
| `docker.exit_code` | container | The container's last exit code, reported whatever its state. It is `0` while the container runs; a container that is restarting still carries the code it stopped with |
| `docker.containers_running` | the host | How many of the watched containers are running |
| `docker.containers_total` | the host | How many containers are watched |

`docker.state` and `docker.health` are words, so they have no graph; a failed reading
of either has none either. The counts, `docker.restart_count` and `docker.exit_code`
do.

Because `docker.exit_code` is reported in every state, a rule on it alone also matches
a container caught in the middle of a restart, which still carries its crash code. To
catch a container that has stopped with an error, combine it with the state:
`docker.state == "exited" and docker.exit_code != 0`.

What to expect:

- A collection is limited to 10 seconds in all, and at most 8 containers are looked at
  at once.
- A container removed while the check is running is skipped for that round, not
  reported as an error. Its last readings stay, marked *stale*, until it is
  [forgotten](/pulsix/user/items/#forgetting-an-item): automatically after seven days by
  default, or by hand from the host page.
- If the engine cannot be reached — no socket, permission denied, the engine stopped,
  no answer in time — the two count readings show *collection failed* with the cause.
  The containers' readings stop arriving and turn *stale*, and rules on them go
  *unknown* after three intervals, like any silent item.
- A container that cannot be looked at for another reason shows *collection failed* on
  its own four readings; the others keep reporting.
- A container whose name is longer than 512 bytes, is not valid text or contains a
  control character is left out and not counted, so it cannot cost the host's other
  readings. A state or health word that breaks the [limits](#limits-on-what-an-agent-reports)
  shows *collection failed* on that reading instead.
- A container that is gone stays listed, with its last readings marked *stale*, until it
  is [forgotten](/pulsix/user/items/#forgetting-an-item) — after seven days by default,
  or at once from the host page. A host holds at most 4096 different readings, so on a host that
  creates many short-lived containers under new names — a CI runner, or `docker compose
  run` without `--rm` — the list can still fill up before that; once it is full, new
  readings, from this check or any other on the host, are not recorded. **Only labeled
  containers** keeps the list to the containers you want watched.
- The agent runs as root on Linux and macOS and as SYSTEM on Windows, which reaches the
  default socket or pipe without further setup. Only the local engine is read, never a
  remote one and never the `DOCKER_HOST` variable; to watch another machine's
  containers, install an agent there.
- An agent from before this check existed does not run it: the check shows no
  readings on the host page until the agent is updated. The rest of its checks keep
  running meanwhile.

On macOS, Docker Desktop may keep the engine's socket in your home folder rather than
at `/var/run/docker.sock`, and the agent, which runs as a system service, does not
find it. If the check shows *cannot reach*, set **socket** to the path Docker Desktop
reports. `docker context inspect` prints it as `Host`, for example
`unix:///Users/you/.docker/run/docker.sock`; leave off the `unix://` and write
`/Users/you/.docker/run/docker.sock`. The socket must be an absolute path, so a
shortcut such as `~/.docker/run/docker.sock` is refused; spell out
`/Users/<name>/.docker/run/docker.sock`.

### The hardware checks

`temperature`, `smart` and `raid` watch the machine itself. None of them is set up for
you: add the ones you want to the hosts they apply to, or to a [monitoring
group](/pulsix/user/monitoring/#monitoring-groups). A host without that hardware shows
*collection failed* for `temperature` and `smart` (and for `raid` outside Linux; on Linux
without software RAID, `raid` reports 0 arrays), so add them only where the hardware
exists.

**`temperature`** reads the sensors the operating system exposes: hwmon and thermal
zones on Linux, the system's sensors on macOS and ACPI thermal zones on Windows. Each
sensor is an item named after it; when two sensors have the same name the later ones
get `#2`, `#3`, and so on. `temp.high_celsius` and `temp.critical_celsius` are the
limits the hardware itself declares and are only reported by sensors that have them.
`temp.sensors`, on the host, is the number of sensors reported. A **sensors** list that
names something the host does not have is not an error as long as at least one entry
matches; if nothing matches, or the host has no sensor at all, `temp.sensors` shows
*collection failed* with "no temperature sensors found" until a round finds one again.
On Linux a drive's own sensor (the `drivetemp` driver) is read like any other, and
reading it can keep a spinning disk from going to sleep: leave such sensors out with a
**sensors** list if your disks should spin down.

**`smart`** runs `smartctl` from smartmontools, which you install on the host:

| Platform | Install | Where the agent looks |
|---|---|---|
| Linux | the `smartmontools` package of your distribution | `/usr/sbin`, `/usr/local/sbin`, `/opt/homebrew/sbin`, `/opt/homebrew/bin` and `/usr/local/bin`, then the agent's `PATH` |
| macOS | `brew install smartmontools` | the same folders as on Linux, then the agent's `PATH` |
| Windows | the installer from the smartmontools project, into its default folder | only `smartctl.exe` in `smartmontools\bin` under the Program Files folder (`C:\Program Files\smartmontools\bin\smartctl.exe`); the agent does not search `PATH` on Windows |

Without it the check shows *collection failed* with "smartctl not found; install
smartmontools", and starts working at the next round once it is installed — the agent
needs no restart.

- `smart.devices`, on the host, is the number of disks the check reads. Problems that
  concern no single disk show as *collection failed* on it, and the next good round
  replaces them with the count: smartctl missing, no disk found, every **devices**
  entry unusable, and "no device with SMART data" — every disk answered but none
  offers SMART readings and none is asleep, as on most virtual machines and USB sticks.
- Each disk is an item named after its device path. A disk behind a RAID controller
  (megaraid, cciss, 3ware, areca, aacraid, sssraid or hpt), where several disks share
  one path, is named `<device> [<type>]`, for example `/dev/sda [megaraid,0]`.
- A disk that is asleep is not woken: it reports nothing while it sleeps. After three
  of the check's intervals its readings turn *stale* and read *unknown*, which makes
  the host *unknown* too, until the disk wakes up. A disk that does not wake for the
  item-expiry period (seven days by default) is
  [forgotten](/pulsix/user/items/#forgetting-an-item), together with its open alerts.
  If disks spin down on a host, list only the always-on disks in **devices**, or
  [ignore](/pulsix/user/items/#ignoring-an-item) the ones that sleep.
- `smart.passed` is 1 when the disk's own health assessment passes and 0 when it
  fails. A failing disk is a **reading**, not a collection error, so a rule on it can
  alert. The sector counters (`smart.reallocated_sectors`, `smart.pending_sectors`,
  `smart.offline_uncorrectable`) come from ATA disks; the `smart.nvme_*` readings
  (wear in percent used, remaining spare capacity in percent, media errors) from NVMe
  drives. A reading a disk does not offer is simply absent.
- A **devices** list replaces the search for disks: exactly the listed disks are read.
  A disk behind a RAID controller cannot be listed — leave **devices** empty to read
  those.
- Entries in **devices** must start with `/dev/`, on Windows too (`/dev/sda`,
  `/dev/pd0`, `/dev/nvme0`, `/dev/csmi0,1`), contain only letters, digits and
  `. _ / , : + @ -`, and must not contain a `..` step. Each entry is non-empty, at most
  255 bytes and free of control characters, and there are at most 64 entries.
- At most four disks are read at once, each within 20 seconds, the whole check within
  60 seconds; a disk that is not done by then shows *collection failed*.
- The agent runs smartctl as root (Linux, macOS) or SYSTEM (Windows), which it needs
  to read the disks.

**macOS: who can replace smartctl.** A smartctl installed with Homebrew belongs to
the user who installed Homebrew, yet the agent runs it as root. Whoever can replace
that file can therefore run commands as root on the machine. Install smartmontools so
that only administrators can change it, and its folders, before you add a `smart`
check.

**`raid`** reads Linux software RAID (mdadm) only. `raid.state` is one of `clean`,
`degraded`, `resyncing`, `recovering`, `checking`, `reshaping` or `inactive`.
`raid.devices_total`, `raid.devices_active` and `raid.devices_failed` count the
array's members; spares count as neither active nor failed, but a failed spare marks
the array `degraded`. `recovering` means degraded and rebuilding: a member is being
rebuilt, for example after a hot spare took over from a failed disk — watch
`raid.devices_failed` as well as `raid.state` to catch that case. `raid.sync_pct` is
the progress of a rebuild, resync or check while one runs, 0 while one waits to
start, and 100 otherwise. `raid.arrays` is the number of arrays found: on a host
without any RAID it is 0, not an error. Intel RST/VROC and DDF containers are
skipped, while the arrays inside them are reported. Hardware RAID controllers are not
read by this check; their disks are visible through `smart` where the controller
allows it. ZFS pools are not covered yet.

An agent from before these checks existed does not run them: they show no readings on
the host page until the agent is updated. The rest of its checks keep running
meanwhile.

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

**On the host:** `inodes` as its own check, `process` by name or pattern,
`heartbeat`, ZFS pool health, resource usage per container
(processor, memory, network and disk I/O) for `docker`, `postgres`, `mysql` and
`redis`, `nginx`, `apache` and `phpfpm`, and `script` for a command of your own
(classic exit-code-plus-performance-data output, or a JSON document).

**From outside the host:** `snmp`; `http` with request headers, authentication and
reading a value out of a JSON answer; and running these checks from several places at
once — from workers and agents in other networks as well as the Pulsix server — with a
choice of whether one, most or all of them must see a failure.

Rules now exist (see [Rules and states](/pulsix/user/rules-and-states/)), and every
new organization starts with a starter rule set covering `cpu`, `memory` and `disk` —
but that set is seeded, editable rows, not a default built into the plugin itself.
`service.state` has none on purpose. A future plugin shipping its own starter rule
the same way is planned but not a feature of the plugin mechanism today.
