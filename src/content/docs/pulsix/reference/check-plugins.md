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

These eighteen run on the host's own agent. They report readings and nothing else — no
state, no severity, no verdict of their own. [Rules](/pulsix/user/rules-and-states/)
are what turn a reading into *ok*, *warn*, *crit* or *unknown*; a plugin only ever
produces the number or word underneath.

| Plugin | Reported per | Readings | Parameters |
|---|---|---|---|
| `cpu` | the host | `cpu.load1`, `cpu.load5`, `cpu.load15`, `cpu.used_pct` | none |
| `memory` | the host | `mem.used_pct`, `mem.available_bytes`, `swap.used_pct` | none |
| `disk` | each mount | `disk.used_pct`, `disk.free_bytes`, `disk.inodes_used_pct` | **mounts** — a list of mount points, one per line; a mount named here is watched whatever its kind. Empty means every real filesystem the host has mounted, network shares included; temporary and virtual filesystems are left out (on Linux also the system's own views such as `/proc`, `/sys` and control groups, container network namespaces, LXC container views, and whatever container runtimes mount under `/run/docker`, `/run/containerd`, `/var/lib/containerd`, `/var/lib/kubelet/pods` and `/run/netns`; `/var/lib/docker` on a partition of its own stays), and so is a mount point longer than 512 characters or containing a tab, line break or other control character |
| `service` | each service | `service.state`, one of `active`, `inactive`, `failed`, `activating`, or `unknown` — which covers both a name the host does not know and one in any other state, a unit shutting down included | **units** — the names to watch, one per line: systemd units on Linux, service names on Windows, launchd labels on macOS. Required |
| `network` | each interface | `net.rx_bytes_per_s`, `net.tx_bytes_per_s` (received and sent bytes per second), `net.rx_errors_per_s`, `net.tx_errors_per_s`, `net.rx_drops_per_s`, `net.tx_drops_per_s` | **interfaces** — a list of interface names, one per line. Empty means every interface that is up, without the loopback interface and the virtual interfaces containers, bridges and tunnels create (names starting with `veth`, `docker`, `br-`, `virbr`, `cni`, `flannel`, `cali`, `vxlan`, `kube-`, `tun`, `tap`, `vnet`, `podman`, `lxcbr` or `lxdbr`). A listed interface is reported even if it is one of those; one the host does not have shows *collection failed* |
| `uptime` | the host | `uptime.seconds`, the time since the host started | none |
| `docker` | each container, and the host for the three counts | `docker.state`, `docker.health`, `docker.restart_count`, `docker.exit_code`, and for the host `docker.containers_running`, `docker.containers_total` and `docker.containers_unreported`; with **resources** on also CPU, memory, network and disk use per container — see [The docker check](#the-docker-check) | **selection**, **label**, **socket** and **resources**, all optional |
| `temperature` | each sensor, and the host for the count | `temp.celsius`, and where the sensor reports them `temp.high_celsius` and `temp.critical_celsius`; for the host `temp.sensors` — see [The hardware checks](#the-hardware-checks) | **sensors** — sensor names, one per line; empty means every sensor |
| `smart` | each disk, and the host for the count | `smart.power_mode`, `smart.passed`, `smart.temperature_celsius`, `smart.power_on_hours`, `smart.reallocated_sectors`, `smart.pending_sectors`, `smart.offline_uncorrectable`, `smart.nvme_percentage_used`, `smart.nvme_available_spare_pct`, `smart.nvme_media_errors`, and for the host `smart.devices` | **devices** — device paths such as `/dev/sda`, one per line; empty means every disk smartctl finds. Needs smartmontools |
| `raid` | each array, and the host for the count | `raid.state`, `raid.devices_total`, `raid.devices_active`, `raid.devices_failed`, `raid.sync_pct`, and for the host `raid.arrays` | **arrays** — array names such as `md0`, one per line; empty means every array. Linux software RAID only |
| `zfs` | each pool, and the host for the count | `zfs.state`, `zfs.capacity_pct`, `zfs.size_bytes`, `zfs.free_bytes`, `zfs.fragmentation_pct`, `zfs.errors_read`, `zfs.errors_write`, `zfs.errors_checksum`, `zfs.data_errors`, `zfs.devices_unhealthy`, `zfs.scan`, `zfs.scan_pct`, `zfs.scrub_age_days`, and for the host `zfs.pools` — see [The hardware checks](#the-hardware-checks) | **pools** — pool names, one per line; empty means every pool. **optional_pools** — pools that may be exported now and then, one per line. Linux only; needs the OpenZFS tools |
| `postgres` | the server, and each database for its size | `pg.up`, `pg.connections`, `pg.max_connections`, `pg.connections_pct`, `pg.in_recovery`, `pg.replication_lag_seconds`, `pg.replication_lag_bytes`, `pg.oldest_xact_seconds`, `pg.database_size_bytes` per database, and for the server `pg.databases_unreported` — see [The database checks](#the-database-checks) | **secret**, required; **databases** — names to report the size of, empty means all |
| `mysql` | the server | `mysql.up`, `mysql.connections`, `mysql.max_connections`, `mysql.connections_pct`, `mysql.replication_state` (`none`, `running`, `connecting` or `stopped`), `mysql.replication_lag_seconds`, `mysql.slow_queries_per_s` — MySQL and MariaDB | **secret**, required |
| `redis` | the server | `redis.up`, `redis.memory_used_bytes`, `redis.memory_max_bytes`, `redis.memory_pct`, `redis.clients`, `redis.role`, `redis.replication_link`, `redis.replication_lag_seconds`, `redis.evicted_keys_per_s` — Redis and Valkey | **secret**, optional |
| `nginx` | the server | `nginx.up`, `nginx.connections_active`, `nginx.connections_reading`, `nginx.connections_writing`, `nginx.connections_waiting`, `nginx.requests_per_s`, `nginx.connections_accepted_per_s`, `nginx.connections_dropped_per_s`; with **api_url** also per zone and upstream — see [The web server checks](#the-web-server-checks) | **url**, **api_url**, **secret**, **verify_tls**, all optional |
| `apache` | the server | `apache.up`, `apache.workers_busy`, `apache.workers_idle`, `apache.workers_busy_pct`, `apache.workers_max`, `apache.workers_busy_max_pct`, `apache.requests_per_s`, `apache.bytes_per_s` | **url**, **secret**, **verify_tls**, all optional |
| `caddy` | the server | `caddy.up`, `caddy.requests_in_flight`, `caddy.requests_per_s`, `caddy.errors_5xx_per_s`; with **upstreams_url** also per upstream | **url**, **upstreams_url**, **secret**, **verify_tls**, all optional |
| `script` | each command (and each value it reports) | `script.status` (`ok`, `warn`, `crit` or `unknown`), `script.output`, `script.exit_code`, `script.duration_seconds`, `script.value` — see [Script checks](/pulsix/reference/script-checks/) | **commands** (names from the host's `agent.yaml`), **format** (`nagios` or `json`) and **timeout_seconds** |
| `phpfpm` | each pool, and the host for the count | `phpfpm.up`, `phpfpm.processes_active`, `phpfpm.processes_idle`, `phpfpm.processes_total`, `phpfpm.processes_busy_pct`, `phpfpm.listen_queue`, `phpfpm.requests_per_s`, `phpfpm.max_children_reached_per_s`, `phpfpm.slow_requests_per_s`, and for the host `phpfpm.pools_down` | **urls**, **secret**, **verify_tls**, all optional |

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
| **resources** | **Measure resource usage**: on or off | off |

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
| `docker.containers_unreported` | the host | How many containers were left out because their names are refused (see below); 0 when none |

`docker.state` and `docker.health` are words, so they have no graph; a failed reading
of either has none either. The counts, `docker.restart_count` and `docker.exit_code`
do.

Because `docker.exit_code` is reported in every state, a rule on it alone also matches
a container caught in the middle of a restart, which still carries its crash code. To
catch a container that has stopped with an error, combine it with the state:
`docker.state == "exited" and docker.exit_code != 0`.

#### Resource usage

With **resources** on, the check also measures what each running container uses. It
is off by default, because asking the engine for a container's usage is its most
expensive request and adds up to seven readings per container.

| Reading | Reported per | Meaning |
|---|---|---|
| `docker.cpu_percent` | container | Processor use; 100 means one full core, so a container busy on two cores reads 200. This holds on Windows too, where the engine's own figure counts all cores as 100 |
| `docker.memory_bytes` | container | Memory in use, without the file cache |
| `docker.memory_percent` | container | `docker.memory_bytes` against the container's memory limit, or the host's memory when it has none; not for Windows containers |
| `docker.net_rx_bytes_per_s`, `docker.net_tx_bytes_per_s` | container | Bytes received and sent per second; only for containers with a network of their own, not for those that share the host's or another container's |
| `docker.block_read_bytes_per_s`, `docker.block_write_bytes_per_s` | container | Bytes read from and written to disk per second |
| `docker.containers_unsampled` | the host | How many containers were not measured this round (see below) |

- Processor use and the per-second readings appear one check interval after you turn
  the option on, and again one interval after a container is recreated.
- A stopped container reads 0 for the values it showed while running, instead of no
  data. A container the agent has not seen running since the agent started shows no
  usage until it runs.
- At most **100** containers per check carry these readings: running containers first,
  by name, then stopped ones that still show their zeros, by name.
  `docker.containers_unsampled` counts the ones left over; a stopped container past the
  limit stops reporting usage altogether. This limit is fixed. To choose which
  containers are measured, use **Only labeled containers**.
- A container that restarts starts its per-second readings afresh.
- With many containers on a slow engine, some readings may show *engine did not answer
  in time*.
- Turning the option off stops these readings, and alerts on them close.

Example rules: `docker.memory_percent > 90` for 5 minutes, or `docker.cpu_percent > 180`
(close to two full cores) for 10 minutes.

What to expect:

- A collection is limited to 10 seconds in all, and at most 8 containers are looked at
  at once.
- A container removed while the check is running is skipped for that round, not
  reported as an error. Its last readings stay, marked *stale*, until it is
  [forgotten](/pulsix/user/items/#forgetting-an-item): automatically after seven days by
  default, or by hand from the host page.
- If the engine cannot be reached — no socket, permission denied, the engine stopped,
  no answer in time — the three count readings show *collection failed* with the cause.
  The containers' readings stop arriving and turn *stale*, and rules on them go
  *unknown* after three intervals, like any silent item.
- A container that cannot be looked at for another reason shows *collection failed* on
  its own four readings; the others keep reporting.
- A container whose name is longer than 512 bytes, is not valid text or contains a
  control character is left out and not counted in the two readings above, so it cannot
  cost the host's other readings. `docker.containers_unreported` counts these containers,
  and it shows *collection failed* when the engine cannot be reached, like the other
  two counts. A state or health word that breaks the [limits](#limits-on-what-an-agent-reports)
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

`temperature`, `smart`, `raid` and `zfs` watch the machine itself. None of them is set up for
you: add the ones you want to the hosts they apply to, or to a [monitoring
group](/pulsix/user/monitoring/#monitoring-groups). A host without that hardware shows
*collection failed* for `temperature` and `smart` (and for `raid` and `zfs` outside Linux; on Linux
without software RAID, `raid` reports 0 arrays, and without ZFS, `zfs` reports 0 pools), so add them only where the hardware
exists.

**`temperature`** reads the sensors the operating system exposes: hwmon and thermal
zones on Linux, the system's sensors on macOS and ACPI thermal zones on Windows. Each
sensor is an item named after it; when two sensors have the same name the later ones
get `#2`, `#3`, and so on. `temp.high_celsius` and `temp.critical_celsius` are the
limits the hardware itself declares and are only reported by sensors that have them.
If a sensor stops stating a limit while it still reports its temperature, the limit
shows *collection failed* with "temp.high_celsius is no longer reported" (or
"temp.critical_celsius is no longer reported") instead of its last value. After 24 hours
without the limit the agent stops reporting this error, and the old value is shown as *No longer reported*, is no longer judged, and is forgotten after
the item expiry period; **Forget** on its row removes it at once. This needs an up-to-date agent.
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
| Linux | the `smartmontools` package of your distribution | `/usr/sbin`, `/usr/local/sbin`, `/opt/homebrew/sbin`, `/opt/homebrew/bin`, `/usr/local/bin`, `/opt/local/sbin`, `/opt/local/bin`, then the agent's `PATH` — skipping any copy that fails the check below |
| macOS | a copy in `/Library/PulsixAgent/bin`, or MacPorts (`sudo port install smartmontools`) — see below | `/Library/PulsixAgent/bin` first, then the same folders as on Linux |
| Windows | the installer from the smartmontools project, into its default folder | only `smartctl.exe` in `smartmontools\bin` under the Program Files folder (`C:\Program Files\smartmontools\bin\smartctl.exe`); the agent does not search `PATH` on Windows |

Without it the check shows *collection failed* with "smartctl not found; install
smartmontools", and starts working at the next round once it is installed — the agent
needs no restart.

- `smart.devices`, on the host, is the number of disks the check reads. Problems that
  concern no single disk show as *collection failed* on it, and the next good round
  replaces them with the count: smartctl missing, no disk found, every **devices**
  entry unusable, and "no device with SMART data" — at least one disk answered without SMART
  readings, no other disk has any and none is asleep, as on most virtual machines and
  USB sticks. If every disk failed to answer, `smart.devices` still shows the number of
  disks, and each disk shows its own error.
- Each disk is an item named after its device path. A disk behind a RAID controller
  (megaraid, cciss, 3ware, areca, aacraid, sssraid or hpt), where several disks share
  one path, is named `<device> [<type>]`, for example `/dev/sda [megaraid,0]`.
- A disk that is asleep is not woken. Its `smart.power_mode` reads `standby` while it
  sleeps and `active` once it answers with readings. While it sleeps, its other
  readings wait: they keep their last state (shown with *waiting while standby*), do
  not turn *stale*, and their alerts stay exactly as they were; the host keeps its
  state, and the disk is not forgotten however long it sleeps. When the disk wakes,
  the first new reading decides. Deleting or disabling the rule that judged a waiting
  reading still resolves it at once. An agent from before `smart.power_mode` reports
  nothing for a sleeping disk, so its readings turn *stale* and the host *unknown*
  until the disk wakes; update the agent on hosts whose disks spin down.
- `smart.passed` is 1 when the disk's own health assessment passes and 0 when it
  fails. A failing disk is a **reading**, not a collection error, so a rule on it can
  alert. The sector counters (`smart.reallocated_sectors`, `smart.pending_sectors`,
  `smart.offline_uncorrectable`) come from ATA disks; the `smart.nvme_*` readings
  (wear in percent used, remaining spare capacity in percent, media errors) from NVMe
  drives. A reading a disk does not offer is simply absent. If a disk stops stating a value it
  reported before (its temperature, say), or states it in a form the agent cannot read as a number or flag, while it still reports others, that reading
  shows *collection failed* with "<reading> is no longer reported", for example
  "smart.temperature_celsius is no longer reported", instead of its last value. After 24
  hours the agent stops reporting this error and the old value is shown as *No longer reported* and is
  forgotten after the item expiry period; **Forget** on its row removes it at once. This and the `smart.devices` text need an up-to-date agent. A disk that is asleep or could not be read in a round is not
  affected.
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

**Only a smartctl that only administrators can change.** The agent runs smartctl as
root, so it runs a copy only when the file, every folder above it and every link on the
way belong to root and nobody else can write them. A copy anyone else could replace is
skipped; if no other is found the check reports, for example, *smartctl at
/opt/homebrew/sbin/smartctl is not safe to run as root …; install it in a root-owned
location*. On Linux the distribution's package is fine as it is (on older Debian systems
with a group-writable `/usr/local`, use the package or tighten that folder).

On a Mac, Homebrew's folders belong to the user who installed it, so its smartctl is
refused. Copy it into the agent's own helper folder, `/Library/PulsixAgent/bin`, which
the agent's installer creates for root, from a shell of the user who owns Homebrew:

```sh
p="$(brew --prefix)/sbin/smartctl"; [ -e "$p" ] || p="$(brew --prefix)/bin/smartctl"
src="$(readlink -f "$p")"
otool -L "$src"   # should list only libraries under /usr/lib and /System
sudo install -o root -g wheel -m 755 "$src" /Library/PulsixAgent/bin/smartctl
```

Repeat it after updating smartmontools. MacPorts (`sudo port install smartmontools`)
installs into the root-owned `/opt/local` and needs no copy. The same folder serves the
ZFS programs; a ZFS program found only in an unsafe place makes the `zfs` check report an
error rather than "no pools".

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
allows it. ZFS pools are read by `zfs`, below.

**`zfs`** reads the health of ZFS pools on Linux, one item per pool. It needs the
OpenZFS command line tools (`zpool` and `zfs`) on the host and a loaded ZFS module; the
agent finds the tools in the usual system folders or on its `PATH`, also after you
install them later. A host without ZFS is not an error: `zfs.pools`, the number of pools
reported, is then 0. The **pools** parameter limits the check to the pools you list;
empty means every pool. A pool listed in **pools** that is not imported reads
`zfs.state = MISSING`. List pools that are imported only now and then, such as a
backup pool on a USB disk, in **optional_pools** instead: while such a pool is
exported it reads `zfs.state = EXPORTED`. Its other readings then wait, as a sleeping
disk's do: they keep their last state and alerts, do not turn *stale*, and the host
keeps its state; once the pool is imported again, the first new readings decide. A
`MISSING` pool's readings wait the same way, while the `zfs.state` rule reports it. A pool counts as exported only after `zpool export`:
a disk pulled while its pool is still imported leaves the pool `UNAVAIL` or
`SUSPENDED`, which a rule on `zfs.state` reports, so export the pool before you unplug
it. **optional_pools** does not narrow the check: with
**pools** empty, every imported pool is still reported. Pulsix only reads; it never
starts or stops a scrub.

| Reading | Meaning |
|---|---|
| `zfs.state` | The pool's health: `ONLINE`, `DEGRADED`, `FAULTED`, `OFFLINE`, `UNAVAIL`, `REMOVED` or `SUSPENDED`; `EXPORTED` for a pool in **optional_pools** that is not imported, `MISSING` for a pool in **pools** that is not imported |
| `zfs.capacity_pct` | How full the pool is, in percent |
| `zfs.size_bytes`, `zfs.free_bytes` | The pool's size and its free space, in bytes |
| `zfs.fragmentation_pct` | Free-space fragmentation, in percent; not reported where ZFS prints none |
| `zfs.errors_read`, `zfs.errors_write`, `zfs.errors_checksum` | Read, write and checksum errors, added up over the pool, its groups of disks and its disks |
| `zfs.data_errors` | Files with permanent data errors |
| `zfs.devices_unhealthy` | Disks that are not `ONLINE` (spares waiting for work are not counted) |
| `zfs.scan` | What the pool is doing: `none`, `scrub`, `resilver` (a rebuild after replacing a disk counts as one) or `scrub_paused` |
| `zfs.scan_pct` | Progress of the running scrub or resilver, in percent; 100 when none runs |
| `zfs.scrub_age_days` | Days since the pool was last scrubbed, with fractions |
| `zfs.pools` | For the host: the number of pools reported |

**How the scrub age is counted.** While no scrub runs, `zfs.scrub_age_days` is the time
since the last scrub finished. While a scrub runs or is paused it is the time since that
scrub started, so a routine monthly scrub does not make the pool look neglected. After a
resilver, a cancelled scrub or a scrub that only checks for errors, which are not full
scrubs, the agent keeps the last finished scrub it saw. A pool that has never been
scrubbed, or whose last scrub the agent has not seen, counts from the day the pool was
created, so a pool that was never scrubbed is not an error. Only when the age would
count from the creation date of a pool that is not `ONLINE` or `DEGRADED` does it show
*collection failed*, because that date is not read then. The agent remembers the last
scrub only while it runs: after an agent restart the age counts from the pool's creation
(or from a running scrub's start) until the next scrub finishes. A pool that is
re-created under the same name starts counting again.

If `zpool` fails or times out, the pool readings turn *stale* and the host *unknown*. If
only part of the information cannot be read, the affected readings show *collection
failed* and the rest keep their values. A pool that is unavailable shows *collection
failed* for its size, free space and how full it is. A pool that is exported and is
in neither list simply stops reporting: its readings turn *stale* and the host
*unknown* until it is imported again, so put such pools in **optional_pools**. The same
happens to a pool you take out of **optional_pools** while it is exported, and when
ZFS or its tools are missing from the host altogether no pool reads `EXPORTED` or
`MISSING`.

An agent from before **optional_pools** existed refuses a check in its own
`agent.yaml` that sets it, and does not report the pools listed only there; update the
agent before you move a pool from **pools** to **optional_pools**.

An agent from before these checks existed does not run them: they show no readings on
the host page until the agent is updated. The rest of its checks keep running
meanwhile.

### The database checks

`postgres`, `mysql` and `redis` report the health of a database server: whether it
answers, how full its connection and memory limits are, and how replication is doing.
They run on the host's agent and connect to a server the host can reach, normally one
on the host itself. Where the server is and how to log in is not part of the check: it
lives in a **secret** in the host's `agent.yaml`, which the check names with its
**secret** parameter, so no password is ever stored on the Pulsix server. See [Secrets
for the database checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks)
for the fields and for the user to create on each server. None of the three is set up
for you: add the ones you want to the hosts that run the server, or to a [monitoring
group](/pulsix/user/monitoring/#monitoring-groups). They only read; Pulsix never changes
anything in a database.

| Plugin | Servers | Parameters |
|---|---|---|
| `postgres` | PostgreSQL 10 and newer | **secret**, required. **databases** — database names to report the size of, one per line, at most 64 of at most 63 bytes each; empty means every database that accepts connections, without the templates |
| `mysql` | MySQL 8.0 and newer, MariaDB 10.5.9 and newer | **secret**, required. **schema_sizes** — *Report the size of each schema*, off by default |
| `redis` | Redis 5 and newer, Valkey, and other servers that speak the Redis protocol | **secret**, optional. Without one the check reads `127.0.0.1:6379` without logging in |

All three run on Linux, macOS and Windows. A Unix socket can be used on Linux and
macOS only. An agent from before these checks existed skips them: they show no readings
until the agent is updated, and the rest of its checks keep running.

#### Readings of `postgres`

| Reading | Reported per | Kind | Meaning |
|---|---|---|---|
| `pg.up` | the server | number | 1 when the agent connected and queried the server, 0 when it could not |
| `pg.connections` | the server | number | Client connections currently open |
| `pg.max_connections` | the server | number | The server's `max_connections` |
| `pg.connections_pct` | the server | number | The two readings above as a percentage |
| `pg.in_recovery` | the server | number | 1 on a standby, 0 on a primary |
| `pg.replication_lag_seconds` | the server | number | On a standby: 0 when everything received has been applied, otherwise the time since the last applied transaction. On a primary: 0 |
| `pg.replication_lag_bytes` | the server | number | On a standby: the amount of received but not yet applied log, in bytes. On a primary: 0 |
| `pg.oldest_xact_seconds` | the server | number | Age of the oldest open transaction of any other client connection; 0 when there is none. Autovacuum and other background workers are not counted |
| `pg.database_size_bytes` | each database | number | The database's size in bytes |
| `pg.databases_unreported` | the server | number | How many databases were left out of the report, because there are more than 256 or because their names are refused; 0 when none |
| `pg.replicas` | the server | number | How many replicas stream from this server right now |
| `pg.replica_lag_bytes` | each replica | number | How much of this server's log the replica has not yet applied, in bytes |
| `pg.replica_lag_seconds` | each replica | number | How far behind the replica is in time; 0 when it has applied everything |
| `pg.replica_state` | each replica | word | `streaming`, `catchup`, `startup` or `stopping` |

Each database is an item named after it. At most 256 databases are reported; with more,
the remainder is not reported, and `pg.databases_unreported` counts it, so a rule such as
`pg.databases_unreported > 0` tells you that databases are not being watched. A database whose size the monitoring user may not read
shows *collection failed* with "no privilege to read the size" on its own reading. A
name in **databases** that the server does not have shows "database does not exist". A
database whose name Pulsix would refuse as an item name (longer than 512 bytes, invalid
text or a control character) is left out.

Any server that streams to replicas reports them, a primary as well as a standby that
passes its log on. Each replica is an item named `replica:<name>@<address>`: the name is
the replica's application name, and the address is `local` when it connects over a
local socket, so two replicas that keep the default name stay apart. **databases** does
not limit them. Backup and archiving tools that stream the log (`pg_basebackup`,
`pg_receivewal`, `barman_receive_wal`) and the short-lived workers that copy tables for
a new subscription are not replicas and are left out; subscriptions themselves count.
A standby that has just connected counts from its first reply. Right after a write
that follows a quiet spell, the server may not know the time lag yet; that round
leaves `pg.replica_lag_seconds` out rather than showing an error. Without `pg_monitor`,
or if the replicas cannot be read, `pg.replicas` shows *collection failed* and no
replica items are reported that round; the rest of the check is unaffected. Example rules:
`pg.replica_lag_seconds > 60`, or `pg.replicas < 2` on the server item.

#### Readings of `mysql`

| Reading | Reported per | Kind | Meaning |
|---|---|---|---|
| `mysql.up` | the server | number | 1 when the agent connected and queried the server, 0 when it could not |
| `mysql.connections` | the server | number | Client connections currently open |
| `mysql.max_connections` | the server | number | The server's `max_connections` |
| `mysql.connections_pct` | the server | number | The two readings above as a percentage |
| `mysql.replication_state` | the server | word | `none` (not a replica), `running` (both replication threads run), `connecting` (the server is connecting to its source) or `stopped` (anything else) |
| `mysql.replication_lag_seconds` | the server | number | Seconds behind the source; 0 on a server that is not a replica |
| `mysql.slow_queries_per_s` | the server | number | Slow queries per second, by the server's own slow-query counter |
| `mysql.schema_size_bytes` | each schema | number | With **schema_sizes** on: the schema's data and index size in bytes |
| `mysql.schemas_unreported` | the server | number | With **schema_sizes** on: how many schemas were left out, because there are more than 256 or their names are refused; 0 when none |

- With several replication sources — every channel on MySQL, every named connection on
  MariaDB — all of them are judged: the state is the worst one and the lag is the
  largest. MySQL Group Replication's internal channels are ignored.
- A replica that is not running reports *collection failed* with "replication is not
  running" on the lag reading, and one that runs but cannot tell its lag with
  "replication lag is unknown". Never 0 for an unknown lag.
- `mysql.slow_queries_per_s` is a rate: it is absent on the first reading, after the
  server restarted or its counter was reset, and the next reading reports again.
- Error texts from the replication threads (`Last_Error`) are never reported, because
  they can quote statements and data.
- **schema_sizes** reports each schema as an item named after it, without the system
  schemas, at most 256. It is off by default because the query can be slow on servers
  with very many tables; the server stops it after 4.5 seconds. If it fails or times
  out, only `mysql.schemas_unreported` shows the error and the rest of the check keeps
  working. The login needs to see the tables: `GRANT SHOW VIEW ON *.* TO '<user>'@'%'`
  is enough and does not let it read any data. Schemas it cannot see are not reported,
  and a schema whose tables it cannot see reads 0, like a schema without tables. If
  every schema reads 0, the login is most likely missing `SHOW VIEW`.
  On MySQL 8 the sizes come from the server's statistics cache, which refreshes about
  once a day by default (`information_schema_stats_expiry`).

#### Readings of `redis`

| Reading | Reported per | Kind | Meaning |
|---|---|---|---|
| `redis.up` | the server | number | 1 when the agent connected and queried the server, 0 when it could not |
| `redis.memory_used_bytes` | the server | number | Memory the server uses for its data |
| `redis.memory_max_bytes` | the server | number | The server's `maxmemory`, or the host's total memory when that is 0 (no limit) |
| `redis.memory_pct` | the server | number | The two readings above as a percentage |
| `redis.clients` | the server | number | Connected clients |
| `redis.role` | the server | word | `primary` or `replica` |
| `redis.replication_link` | the server | word | `none` on a primary, `up` or `down` on a replica |
| `redis.replication_lag_seconds` | the server | number | On a replica, seconds since it last heard from its primary; on a primary, 0. While the link is down it shows *collection failed* with "replication link is down" |
| `redis.evicted_keys_per_s` | the server | number | Keys the server removed per second to stay within `maxmemory`; absent on the first reading and after a restart or counter reset |
| `redis.rdb_last_bgsave_status` | the server | word | `ok` or `err`: how the last snapshot to disk went |
| `redis.rdb_last_save_age_seconds` | the server | number | Seconds since the last successful snapshot, or since the server started when there has been none |
| `redis.rdb_changes_since_last_save` | the server | number | Changes not yet in a snapshot |
| `redis.aof_enabled` | the server | number | 1 when the append-only file is on, 0 when not |
| `redis.aof_last_write_status` | the server | word | `ok` or `err`: the last write to the append-only file |
| `redis.aof_last_bgrewrite_status` | the server | word | `ok` or `err`: the last rewrite of the append-only file |
| `redis.loading` | the server | number | 1 while the server loads its data from disk, 0 otherwise |

A server that leaves a field out of its answer gives *collection failed* on the
readings that need it, for example "memory limit unknown", and the rest keep reporting.
The persistence readings need no permission beyond the one the check already has. A
server with snapshots switched off shows an ever-growing `redis.rdb_last_save_age_seconds`,
so do not alert on it there; `redis.rdb_last_bgsave_status` is `err` is the rule to start
with.

#### When the server cannot be read

- If the agent cannot connect, log in or query, the `….up` reading is **0** and every
  other reading of the server shows *collection failed* with the reason. A `postgres`
  database size reports nothing in that round. A rule on `pg.up`, `mysql.up` or
  `redis.up` raises the alert, and the other readings say why.
- A check whose **secret** is not in the host's `agent.yaml` shows *Secret … is not
  defined in agent.yaml on this host* on its `….up` reading. That is a configuration
  error and reads *unknown*, not 0.
- A secret whose field is wrong shows which one, for example "secret field `port` is not
  a valid port", never its value. A `postgres` **sslrootcert** the agent cannot read
  shows "secret field `sslrootcert` cannot be read", and one that holds no certificate
  "secret field `sslrootcert` is not a CA file".
- The reason is always one of a fixed set of texts, prefixed with the plugin name:
  *connection refused*, *timed out*, *host not found*, *TLS handshake failed* (also when the server refused the
  agent's client certificate, or wanted one and got none),
  *authentication failed*, *permission denied*, *server error*, *connection failed* and
  *unexpected server response*. Where the server gave an error code, it is added —
  `authentication failed (SQLSTATE 28P01)` for PostgreSQL, `permission denied (error
  1227)` for MySQL and MariaDB — so you can look it up. The server's own message is
  never shown, since it can quote the user name, the host or the statement; with a fixed
  text and a code no credential and no data can leak into Pulsix.
- A round is limited to 10 seconds. Within it, `postgres` has the server stop a
  statement after 5 seconds, `mysql` gives each query 5 seconds, and `redis` has the
  10 seconds only. A server that is too slow reads *timed out*.
- `mysql` treats any failed query as the server being down. A user without the
  `REPLICATION CLIENT` privilege (`REPLICA MONITOR` on MariaDB) therefore reads
  `mysql.up = 0` with "permission denied" and the server's error code, not a partial
  reading.

#### Good to know

- **Rules apply to every key**: a rule on `pg.up` judges every `postgres` check, and
  likewise `mysql` and `redis`. The forms suggest the plugin name as the key, but a
  second server of the same type on one host can use any other key and is judged by the
  same rules.
- **`postgres` without `pg_monitor`** cannot read the number of connections or the age
  of the oldest transaction; those readings show *collection failed* with "no privilege
  to see other sessions" instead of a number that is too low.
- **Behind PgBouncer**, the agent sends `statement_timeout` as a startup parameter,
  which PgBouncer refuses unless it is listed in `ignore_startup_parameters`. Add
  `statement_timeout` there, or point the secret at PostgreSQL itself.
- **`mysql` with `tls` left at `preferred`** (the default) neither checks the server's
  certificate nor refuses a connection without encryption. When the server is not on
  the same host, set `tls` to `true`, which needs a server certificate the host trusts
  (MySQL's automatically generated one is self-signed; use `skip-verify` for an
  encrypted connection that is not verified).
- **`redis` with `tls` left at `false`** sends the password unencrypted. When the server
  is not on the same host, use `true` or `skip-verify`.
- `pg.replication_lag_seconds` and `pg.replication_lag_bytes` describe the server's own
  position as a standby; a primary reports 0 there and its replicas' lag under each
  `replica:…` item.
- The new readings need an updated agent. Update the Pulsix server before turning on
  **schema_sizes**: an older server refuses the option.
- To watch one database server from another host, run the agent on the host that can
  reach it and point the secret's `host` there; the server does not need an agent of
  its own.

### The web server checks

`nginx`, `apache`, `caddy` and `phpfpm` report the health of a web server by reading its
own status page: whether it answers, how many connections or workers are busy, and how
many requests it serves. They run on the host's agent and request the page over HTTP
or HTTPS, normally from the server on the host itself. Most of these
pages are off by default; until the page answers, the `….up` reading is 0 with the
reason. Add the few lines under [Switching on the status page](#switching-on-the-status-page). None
of the four is set up for you: add the ones you want to the hosts that run the server,
or to a [monitoring group](/pulsix/user/monitoring/#monitoring-groups). They only read
a page; Pulsix never changes anything in a web server, and only numbers from the page
are reported, never its text.

| Plugin | Servers | Parameters |
|---|---|---|
| `nginx` | nginx with the `stub_status` module, which the usual packages include | **url**, default `http://127.0.0.1/nginx_status` |
| `apache` | Apache httpd 2.4 with `mod_status` | **url**, default `http://127.0.0.1/server-status?auto`. The agent adds `?auto` when the URL has no such query key |
| `caddy` | Caddy 2.6 and newer | **url**, default `http://127.0.0.1:2019/metrics`, the admin endpoint. A `metrics` handler served by a site works as well |
| `phpfpm` | PHP-FPM 7.4 and newer | **urls**, one pool per line, at most 16: a status page URL (the agent adds `?json` when a URL has no such query key), or the pool's own address with its status path, see [Reading a pool directly](#reading-a-pool-directly) |

All four also take these parameters, all optional:

- **secret** — the name of a secret in the host's `agent.yaml` that holds a login for
  HTTP basic authentication. Without one, no login is sent. See [Secrets for the web
  server checks](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks).
- **verify_tls** — for an `https` URL, whether the server's certificate is verified.
  On by default; switched off, any certificate is accepted.

The URL must start with `http://` or `https://` and name a host; it may not contain a
user name, a fragment or the `{address}` placeholder of the `http` check. The agent
requests it exactly as written, so a URL can also name another host, but it is the
agent's host that sends the request. The check forms leave the URL empty to mean the
default. For `urls` the form shows no default: an empty list means one pool at
`http://127.0.0.1/status`.

All four run on Linux, macOS and Windows. An agent from before these checks existed
skips them: they show no readings until the agent is updated, and the rest of its checks
keep running.

#### Readings of `nginx`

| Reading | Reported per | Kind | Meaning |
|---|---|---|---|
| `nginx.up` | the server | number | 1 when the page was read, 0 when not |
| `nginx.connections_active` | the server | number | Open client connections, including those waiting |
| `nginx.connections_reading` | the server | number | Connections where nginx is reading the request |
| `nginx.connections_writing` | the server | number | Connections where nginx is sending the answer |
| `nginx.connections_waiting` | the server | number | Idle keep-alive connections |
| `nginx.requests_per_s` | the server | number | Requests per second |
| `nginx.connections_accepted_per_s` | the server | number | Accepted connections per second |
| `nginx.connections_dropped_per_s` | the server | number | Connections per second that were accepted but not handled, for example because a limit was reached. Above 0 means nginx is refusing clients |

**nginx Plus.** Set **api_url** to the API base including its version, for example
`http://127.0.0.1/api/9`, and the check also reports each server zone as an item
`zone:<name>` and each upstream as `upstream:<name>`, at most 64 of each:

| Reading | Reported per | Kind | Meaning |
|---|---|---|---|
| `nginx.api_up` | the server | number | 1 when the API was read, 0 when not; the zones and upstreams then show why |
| `nginx.api_items_unreported` | the server | number | Zones and upstreams left out beyond 64 |
| `nginx.zone_processing` | each zone | number | Requests in progress |
| `nginx.zone_requests_per_s`, `nginx.zone_responses_4xx_per_s`, `nginx.zone_responses_5xx_per_s` | each zone | number | Requests, and answers with 4xx and 5xx statuses, per second |
| `nginx.zone_received_bytes_per_s`, `nginx.zone_sent_bytes_per_s` | each zone | number | Bytes received and sent per second |
| `nginx.upstream_peers`, `nginx.upstream_peers_up`, `nginx.upstream_peers_unavailable` | each upstream | number | Servers in the upstream, those available, and those marked failed |
| `nginx.upstream_active` | each upstream | number | Active connections to its servers |
| `nginx.upstream_requests_per_s`, `nginx.upstream_responses_5xx_per_s`, `nginx.upstream_fails_per_s` | each upstream | number | Requests, 5xx answers and failed attempts per second |

The status page in **url** still applies; nginx Plus offers it too, so keep a
`stub_status` location next to the `api` one, both reachable from this host only. The
login from **secret** is sent to the API as well. An agent from before this release
ignores **api_url**.

#### Readings of `apache`

| Reading | Reported per | Kind | Meaning |
|---|---|---|---|
| `apache.up` | the server | number | 1 when the page was read, 0 when not |
| `apache.workers_busy` | the server | number | Workers serving a request |
| `apache.workers_idle` | the server | number | Workers waiting for one |
| `apache.workers_busy_pct` | the server | number | Busy workers as a percentage of busy plus idle ones. 100 means no worker is free and new requests wait |
| `apache.workers_max` | the server | number | The most workers the server may run (`MaxRequestWorkers`), as its status page shows it |
| `apache.workers_busy_max_pct` | the server | number | Busy workers against that limit. 100 means every allowed worker is busy and new requests queue |
| `apache.requests_per_s` | the server | number | Requests per second |
| `apache.bytes_per_s` | the server | number | Bytes sent per second |

`apache.workers_busy_pct` is measured against the workers Apache has started, so it can
read 100 while Apache could still start more; `apache.workers_busy_max_pct` is the one
to alert on, for example above 90. After a graceful reload — especially one that lowers
the limit — the status page can keep showing the old, higher limit until the worker
processes started before are replaced; a full restart corrects it. Until then
`apache.workers_busy_max_pct` reads lower than it is, never above 100. Figures per site
(virtual host) are not available from the status page. The two rates need `ExtendedStatus On`,
which is the default since Apache 2.3.6; with `ExtendedStatus Off` they show *collection
failed* with "not reported by the server (ExtendedStatus Off)" and the rest keeps
reporting.

#### Readings of `caddy`

| Reading | Reported per | Kind | Meaning |
|---|---|---|---|
| `caddy.up` | the server | number | 1 when the page was read, 0 when not |
| `caddy.requests_in_flight` | the server | number | Requests being served right now |
| `caddy.requests_per_s` | the server | number | Requests per second |
| `caddy.errors_5xx_per_s` | the server | number | Answers with a status of 500 to 599 per second |

Caddy counts a request once for every handler it passes through. The check takes the
largest count among the handlers of a server, which is the outermost one and sees every
request, and adds the servers up. The request readings exist only when the HTTP metrics
are switched on in Caddy; without them `caddy.up` is 1 and the other three show
*collection failed* with "HTTP metrics are not enabled in Caddy". When the metrics page
is served by a site's `metrics` handler instead of the admin endpoint, the agent's own
request is counted too, so `caddy.requests_in_flight` is at least 1.

**Upstreams.** Set **upstreams_url** to the admin endpoint's upstream list, for example
`http://127.0.0.1:2019/reverse_proxy/upstreams`, and each reverse-proxy upstream becomes
an item `upstream:<address>`, at most 64:

| Reading | Reported per | Kind | Meaning |
|---|---|---|---|
| `caddy.admin_up` | the server | number | 1 when the upstream list was read, 0 when not |
| `caddy.upstreams_unhealthy` | the server | number | Upstreams Caddy considers unhealthy |
| `caddy.upstreams_unreported` | the server | number | Upstreams left out beyond 64 |
| `caddy.upstream_healthy` | each upstream | number | 1 when healthy, 0 when not |
| `caddy.upstream_requests` | each upstream | number | Requests in flight to it |
| `caddy.upstream_fails` | each upstream | number | Failures currently counted against it |

Health comes from the metrics page the check already reads, so it only means something
when active or passive health checks are configured in Caddy; failures are counted only
with passive health checking (`fail_duration`). Upstreams whose addresses come from a
dynamic source (DNS lookups, service discovery) appear as new items whenever their
addresses change, count toward the host's item limit until they expire, and read "not
reported by the server" for health. A good first rule: `caddy.upstreams_unhealthy > 0`.
An agent from before this release ignores **upstreams_url**.

#### Readings of `phpfpm`

Each URL is a pool and an item named after that URL.

| Reading | Reported per | Kind | Meaning |
|---|---|---|---|
| `phpfpm.pools_down` | the host | number | How many of the listed pools could not be read in this round |
| `phpfpm.up` | each pool | number | 1 when the page was read, 0 when not |
| `phpfpm.processes_active` | each pool | number | Processes serving a request |
| `phpfpm.processes_idle` | each pool | number | Processes waiting for one |
| `phpfpm.processes_total` | each pool | number | Processes started |
| `phpfpm.processes_busy_pct` | each pool | number | Active processes as a percentage of the processes started. It is not measured against `pm.max_children`, which the page does not state |
| `phpfpm.listen_queue` | each pool | number | Requests waiting for a free process. Above 0 means the pool is out of processes |
| `phpfpm.requests_per_s` | each pool | number | Requests per second |
| `phpfpm.max_children_reached_per_s` | each pool | number | Times per second the pool wanted more than `pm.max_children` processes. Above 0 means the limit is too low |
| `phpfpm.slow_requests_per_s` | each pool | number | Requests per second slower than the pool's `request_slowlog_timeout` |

A URL listed twice is read once. The pool's own name from the page is not reported; the
URL names it. Each pool's page is read up to 1 MiB, enough for a status page with the
process list of about 2,500 processes.

#### When the page cannot be read

- If the agent cannot request the page or does not understand the answer, the `….up`
  reading is **0** and every other reading of it shows *collection failed* with the
  reason. For `phpfpm` that is per pool, and `phpfpm.pools_down` counts them. A rule on
  `nginx.up`, `apache.up`, `caddy.up` or `phpfpm.pools_down` raises the alert.
- A check whose **secret** is not in the host's `agent.yaml` shows *Secret … is not
  defined in agent.yaml on this host* on its `….up` reading (on `phpfpm.pools_down` for
  `phpfpm`). That is a configuration error and reads *unknown*, not 0.
- The reason is one of a fixed set of texts, prefixed with the plugin name: *connection
  refused*, *timed out*, *host not found*, *TLS handshake failed*, *connection failed*,
  *authentication failed (HTTP 401)*, *permission denied (HTTP 403)*, *HTTP status*
  followed by the code, *response too large* and *unexpected response format*. A secret that
  is malformed shows *secret field `basic_auth_user` is required* or *secret field `…` is
  not known* (with the name of the field), and a collection that failed in some other way
  shows *collection failed unexpectedly*. Neither
  the URL, nor a header, nor any text of the page is ever shown.
- A round is limited to 10 seconds, and one request to 5. The `phpfpm` pools are read
  at the same time.
- Rates (`…_per_s`) report nothing in the first round after the check starts, the agent
  restarts or the check is edited, and after the server's counters were reset: a
  restart of the server, or for `phpfpm` of the pool. The next round reports again.

#### Good to know

- **Redirects are not followed**: a `301` or `302` shows as *HTTP status 301*. Write the
  URL as the server serves it, for example with the `https` scheme when the server
  redirects to it.
- **Proxy settings are ignored**: the agent does not use `HTTP_PROXY`, `HTTPS_PROXY` or
  `NO_PROXY` for these checks, so the login never goes to a proxy.
- **The page of a public site is a risk**: nobody but the monitoring agent should read
  it. Restrict it to local requests as shown below, or require a login and give the
  check a secret.
- **TLS**: an `https` URL needs TLS 1.2 or newer, and a certificate the host trusts
  unless **verify_tls** is off. A page on `127.0.0.1` over `https` fails verification
  when the certificate names a different host; the URL must use the name in the
  certificate, or **verify_tls** must be off.
- To watch a web server from another host, run the agent on a host that can reach it
  and put the server's address in the URL; the server does not need an agent of its
  own.

#### Switching on the status page

Each snippet makes the page answer local requests only. Reload the server afterwards.

**nginx** — add this `location` inside the `server` block that answers
`http://127.0.0.1/`, then reload:

```nginx
location = /nginx_status {
    stub_status;
    allow 127.0.0.1;
    allow ::1;
    deny all;
}
```

If the page lives in another server block or on another port, change the **url**
parameter to match.

**Apache** — with `mod_status` loaded (`a2enmod status` on Debian and Ubuntu):

```apache
<Location "/server-status">
    SetHandler server-status
    Require local
</Location>
ExtendedStatus On
```

**Caddy** — the admin endpoint listens on `localhost:2019` by default and serves
`/metrics`. The HTTP request metrics must be switched on in the global options block of the
Caddyfile. How depends on the version.

Caddy 2.6 to 2.8:

```caddyfile
{
    servers {
        metrics
    }
}
```

Caddy 2.9 and newer:

```caddyfile
{
    metrics
}
```

To serve the page from a site instead, add a `metrics` handler bound to local requests:

```caddyfile
:8081 {
    bind 127.0.0.1
    metrics /metrics
}
```

and use `http://127.0.0.1:8081/metrics` as the URL.

**PHP-FPM** — turn the status page on in each pool, for example in
`/etc/php/8.3/fpm/pool.d/www.conf`, then reload PHP-FPM:

```ini
pm.status_path = /status
```

PHP-FPM does not answer HTTP itself, so the web server in front of it must pass that path
on. With nginx, restricted to local requests (adjust the socket to your PHP-FPM):

```nginx
location = /status {
    allow 127.0.0.1;
    allow ::1;
    deny all;
    include fastcgi_params;
    fastcgi_param SCRIPT_FILENAME $fastcgi_script_name;
    fastcgi_pass unix:/run/php/php8.3-fpm.sock;
}
```

Use the URL of that location, for example `http://127.0.0.1/status`. A server with
several pools needs one `pm.status_path` and one location per pool, and each URL is
listed in **urls**.

#### Reading a pool directly

The agent can also ask the pool itself, with no web server location in between. Write
the pool's listen address and its status path as one line in **urls**:

```text
fcgi://127.0.0.1:9000/status
unix:/run/php/php8.3-fpm.sock:/status
```

- `fcgi://HOST:PORT/PATH` for a pool listening on a TCP port, `unix:SOCKET:PATH` for one
  listening on a socket. Port and path are always written out; the socket path is
  absolute and at most 103 bytes.
- The path must be the pool's `pm.status_path` exactly. It may contain letters, digits
  and `_ / -` only — no dot and no query; the agent asks for the right format itself.
  A path that is not the pool's status path reads "HTTP status 404" (or "permission
  denied (HTTP 403)" under some pool settings), and nothing on the host is run.
- The agent's user must be allowed to open the socket (usually by being in the pool's
  `listen.group`, or through `listen.mode`), or, for a TCP pool, be allowed by
  `listen.allowed_clients`.
- **secret** and **verify_tls** apply to URL lines only. URL lines and direct lines can
  be mixed.
- Reasons a direct line can show: "socket not found", "permission denied" (the agent may
  not open the socket), "connection refused", "HTTP status 404", "permission denied
  (HTTP 403)" and "timed out".
- Agents need the release that brought this form. An older agent shows such a pool as
  down with "connection failed" until it is updated.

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

These six do not run on the host: the Pulsix server itself connects to the host, the
way a visitor would, and reports what it saw. They need no agent, so they also watch a
switch, a printer, an appliance or a website — any host with **monitored** switched on and an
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
| `icmp` | `icmp.up` (1 when at least one reply came back, else 0), `icmp.failure` (why not, see [Failure reasons](#failure-reasons)), `icmp.loss_pct` (0–100), `icmp.rtt_ms` (average round trip, only when up) | **count** — pings per check, 1–10, default 3. **timeout_s** — 1–30, default 5 |
| `tcp` | `tcp.up`, `tcp.failure`, `tcp.connect_ms` (only when up), `tcp.banner_match` (1 or 0, only with **expect** and when up) | **port** — required. **send** — text written after connecting; in the form, write `\r\n` for a line break, `\t` for a tab and `\\` for a backslash. **expect** — text looked for in what the service sends first (its first 4 KiB). **timeout_s** — 1–30, default 5 |
| `http` | `http.up` (1 when a response came back), `http.status_code`, `http.failure`, `http.response_ms` (until the end of the body), `http.dns_ms`, `http.connect_ms`, `http.tls_ms`, `http.ttfb_ms`, `http.transfer_ms`, `http.redirects`, `http.content_bytes`, `http.cert_expiry_days`, `http.cert_issuer` (see [Timing and certificate](#timing-and-certificate)), `http.assertion` and `http.assertion_actual` (per **assertions** entry), `http.body_match` (1 or 0, only with **body_contains** and when up), `http.json.value` and `http.json.text` (per **json_values** entry) | **url** — required, `http://` or `https://`, may contain `{address}`, no user name or password in it. **method** — `GET` (default), `HEAD`, `OPTIONS`, and with the server setting `PULSIX_PROBE_WRITE_METHODS` also `POST`, `PUT`, `PATCH`, `DELETE`. **headers**, **body**, **content_type** — see [method, headers and body](/pulsix/reference/http-checks/#method-headers-and-body). **follow_redirects** — on by default, at most 10. **verify_tls** — on by default. **body_contains** — text looked for in the first 1 MiB of the body. **json_values** — up to 32 entries `name=JSONPath`, only with `GET`. **assertions** — up to 32 statements about the response, see [Assertions](#assertions). **secret** — credentials from *Settings → Organization → Secrets*. **timeout_s** — 1–60, default 10. See [HTTP checks](/pulsix/reference/http-checks/) |
| `tls` | `tls.up` (1 when the TLS handshake completed), `tls.failure`, `tls.cert_issuer` (who issued the certificate), `tls.handshake_ms` (the handshake alone, without connecting), `tls.cert_valid` (1 when the certificate chain is trusted and matches the name, else 0), `tls.cert_expiry_days` (days until the certificate expires, negative once it has) | **port** — default 443. **server_name** — the name the certificate must match, default the address. **timeout_s** — 1–30, default 10 |
| `dns` | `dns.up` (1 when the name resolved to at least one record), `dns.failure`, `dns.resolve_ms`, `dns.answer_match` (1 or 0, only with **expect** and when up) | **name** — default `{address}`. **type** — `A` (default), `AAAA`, `CNAME`, `MX`, `TXT` or `NS`. **server** — the DNS server to ask, as an address with an optional port; default the Pulsix server's own resolver. **expect** — an answer that must be among the records, compared without regard to case or a trailing dot. **timeout_s** — 1–30, default 5 |
| `snmp` | `snmp.up`, `snmp.failure`, `snmp.response_ms`, `snmp.uptime_seconds`, `snmp.value` and `snmp.text` (per named OID), and per interface `snmp.if.status` (`up`, `down` or `admin_down`), `snmp.if.in_bps`, `snmp.if.out_bps`, `snmp.if.errors` | **secret** — required, a name from *Settings → Organization → Secrets*. **version** — `v2c` (default) or `v3`. **port** — default 161. **timeout_seconds** — 1–30, default 5. **oids** — up to 32 entries `name=OID`. **interfaces** — report every interface. At least one of **oids** and **interfaces**. See [SNMP checks](/pulsix/reference/snmp-checks/) |

Things to know about them:

- **Down is a reading, not a gap.** A refused connection, a timeout or no reply reports
  `….up = 0`, so a rule on it raises an alert, and `….failure` says why (see [Failure
  reasons](#failure-reasons)). The readings that only exist when up are simply absent.
- **`tls` and `http` judge a certificate differently.** `tls` reports a certificate it
  does not trust as up, with `tls.cert_valid` 0 — it is there to watch the certificate.
  `http` with **verify_tls** on refuses such a certificate, which reads `http.up = 0`;
  switch it off to check a service with a certificate of its own.
- **Alert rules apply to every key.** A rule on `http.up` judges every `http` check,
  and likewise for the other five. A second `http` check on the same host under another
  key gets the same alert rules; the forms only suggest the plugin name as the key.
- **Some addresses are never checked.** The Pulsix server refuses to connect to
  itself (loopback), to link-local and cloud metadata addresses, and to every network
  your administrator has excluded; such a check shows *collection failed* with "target
  address not allowed". Private networks are allowed — watching your own network is
  the point. See [`PULSIX_PROBE_DENY_CIDRS`](/pulsix/admin/configuration/environment-variables/).
  Agents probing as [vantage points](#vantage-points) refuse fewer addresses.
- **`icmp` needs permission to ping.** The Pulsix server pings without special
  privileges, which Linux allows only to the groups listed in
  `net.ipv4.ping_group_range`. The standard container setup allows it; where it is
  not allowed, `icmp` shows *collection failed* naming that setting.
- **Several places are possible.** By default a check runs from the Pulsix server
  alone. See [Vantage points](#vantage-points) to probe from agents in other networks too.
- **`snmp` has failures that are not "down".** A device that does not answer reports
  `snmp.up = 0`, but a missing secret or an OID the device does not
  have are errors on the readings (v3 credentials the device refuses read `snmp.up = 0`
  with the failure `auth_or_lost` or `auth`, so the default rule *SNMP device unreachable*
  raises a critical alert with that reason); see [Errors and
  "down"](/pulsix/reference/snmp-checks/#errors-and-down).
- **A down check alerts at once.** Every organization has a rule `<plugin>.up < 1` for
  `icmp`, `tcp`, `http`, `tls` and `dns`, critical, so a failing check raises an alert that
  names the reason. Upgrading adds them to existing organizations too, and a check that is
  failing then alerts on the next evaluation. Delete or disable a rule you do not want.
- **Nothing is set up for you.** New organizations get no checks of this kind; add the
  ones you want. Existing hosts get no SNMP check by themselves.

### Vantage points

By default these checks run from the Pulsix server alone, so "the site is down" and "the
server's line to it is down" look the same. A **vantage point** (*Probing points* in the
app) is a place a check is probed from: the Pulsix server, or an agent in one of your
[monitoring groups](/pulsix/user/monitoring/#monitoring-groups). Every synthetic check has
four parameters for it, under *Probing points* in the check form:

| Parameter | In the form | Default | Meaning |
|---|---|---|---|
| **vantage_manager** | *Probe from the Pulsix server* | on | The Pulsix server probes the host too |
| **vantage_groups** | *Probe from the agents of these groups* | none | Monitoring groups whose agents probe the host, at most 8 |
| **agents_per_group** | *Agents per group* | 3 | How many agents of each group probe, 1 to 10 |
| **fail_policy** | *The check is down when* | `any` | When the check as a whole counts as down: `any`, `majority` or `all` |

A check that names no group behaves as before. At least one vantage point is needed, so
*Probe from the Pulsix server* can only be switched off when a group is named. In the
form, *Agents per group* and *The check is down when* appear once a group is chosen.

**Which agents probe.** For each group, Pulsix takes the agents of the hosts in the group
that are online and up to date enough to probe (agents from before this feature are
skipped), never the checked host itself, and picks up to **agents_per_group** of them. The
choice is stable: it does not change from one moment to the next, and when an agent goes
offline only the checks it was probing move to another agent. An agent that two of the
check's groups both choose probes once. The choice is renewed about every 30 seconds.
A host whose owner turned probing off in its `agent.yaml` is never chosen; see
[Probes: probing for other hosts](/pulsix/reference/agent-configuration/#probes-probing-for-other-hosts).

**The fail policy.** Only vantage points with a recent result count: one that has not
reported for more than two intervals plus 30 seconds, or whose probe failed to run (for
example a plugin error), is left out of the vote. Of the rest, a vantage point is *down*
when its `….up` reading is 0.

| Policy | The check is down when | In the form |
|---|---|---|
| `any` | at least one vantage point is down | *any probing point sees it down* |
| `majority` | more than half of them are down | *most probing points see it down* |
| `all` | every one of them is down | *every probing point sees it down* |

For example, a check probed from the Pulsix server and from two agents in a group
`branch-offices`: with `any`, one office losing its line is enough to mark the site down;
with `majority`, two of the three must see the failure; with `all`, only when nobody can
reach it. If no vantage point has a recent result, the check reports *collection failed*
("no vantage point has a recent result"), like a check that cannot be probed.

**What the check's own readings show.** The readings of the check (`http.up`,
`http.response_ms`, and so on) carry the verdict, so rules, alerts and the fleet view work
as they always did. When the verdict is down, the readings are those of the first
vantage point that saw it down; when it is up, those of the first one that saw it up. The
order is the Pulsix server first, then agents by host name.

**On the host page.** Under a check with vantage points, the table *Probing points of*
the check shows one row per location with its status (*up*, *down* or *no result*), the
response time where the check has one, and the age of the result. The graph has a
*Probing point* selector to show one location's history; the history of a location is
kept for 90 days. A *Rules* column shows the verdict of the [rules on single
locations](/pulsix/user/rules-and-states/#rules-on-single-probing-points) for each row.

Things to know about vantage points:

- **A check with a secret is probed from the Pulsix server only.** Credentials are never
  sent to agents. A check that names a **secret** cannot name groups, which means `snmp`
  checks always run from the Pulsix server. The checks shared by the whole installation
  are also probed from the server only, and their form has no vantage parameters.
- **An agent probes from where it is.** The result describes the network path from that
  agent's machine, with its firewall and DNS, not from the Pulsix server. An agent
  refuses only loopback, link-local and cloud metadata addresses. The networks your
  administrator excluded for the server do not apply on agents, so a check with agent
  vantage points can reach whatever the agent's network reaches — choose the groups
  accordingly.
- **Agents carry extra work.** An agent takes at most 200 probes and runs at most four at
  a time, and a few checks per host add little traffic. If a host would exceed 200, other
  agents of the group take the rest.
- **The verdict can lag.** The combined result follows the agents' results with a delay
  of up to one interval, so a failure seen from an agent may take that long to show in
  the check's own readings.
- **A group used as a vantage point cannot be deleted.** Remove it from the checks that
  name it first; the error lists them.
- **ICMP from an agent** needs the same permission to ping as on the server, on the
  agent's machine.

### Failure reasons

Every one of these checks reports a text reading `<plugin>.failure` next to `<plugin>.up`:
`none` while the check is up, otherwise one of these words. It is a fixed list; no error
text from the target is kept.

| Reason | Meaning | Checks |
|---|---|---|
| `dns` | the target's name did not resolve | all |
| `refused` | the connection was refused | `tcp`, `http`, `tls`, `dns`, `snmp` |
| `timeout` | no answer within the timeout | all |
| `unreachable` | no route to the network or host | all |
| `reset` | the connection was reset or closed early | `tcp`, `http`, `tls` |
| `tls` | the TLS handshake failed | `http`, `tls` |
| `certificate` | the certificate did not verify (only with **verify_tls**) | `http` |
| `protocol` | the answer was not valid HTTP | `http` |
| `redirects` | more redirects than the check follows | `http` |
| `nxdomain` | the name does not exist, or has no record of the type asked | `dns` |
| `servfail` | the DNS server answered with an error | `dns` |
| `auth` | the device refused the SNMP v3 credentials and said so | `snmp` |
| `auth_or_lost` | the device set up the SNMP v3 session but did not answer the request: it did not accept the credentials, or the requests were lost | `snmp` |
| `error` | any other failure | all |

Notes:

- `unreachable` is reported for `icmp` only when the sending host itself has no route.
  An "unreachable" reply sent by a router on the way reads `timeout`.
- Where the Pulsix server or an agent runs on Windows, a closed UDP port is not reported
  as such, so `dns` and `snmp` read `timeout` instead of `refused`.
- A check that could not be made at all (a missing secret, an address that is not
  allowed) is still *collection failed*, not a failure reason.
- The reason shows next to the check on the host page and on the alert that
  `<plugin>.up` raises, see [Alerting](/pulsix/user/alerting/#the-reason-on-an-alert).

### Timing and certificate

Besides `http.response_ms`, an `http` check splits the time up:

| Reading | Meaning |
|---|---|
| `http.dns_ms` | looking up names, summed over every hop; absent when the URL is an IP address |
| `http.connect_ms` | opening the connection, summed over hops |
| `http.tls_ms` | the TLS handshake, summed over hops; absent without https |
| `http.ttfb_ms` | from sending the last request to the first byte of the answer |
| `http.transfer_ms` | from the first byte to the end of the body |
| `http.redirects` | redirects followed (0 when **follow_redirects** is off) |
| `http.content_bytes` | body size, counted after decompression; see below for bodies over 1 MiB. Never an error |
| `http.cert_expiry_days` | days until the final https hop's certificate expires (negative once it has); only for https |
| `http.cert_issuer` | who issued that certificate (its common name, else its organization); only for https |

`tls` reports `tls.cert_issuer` the same way. The host page draws the latest split as a bar.
A failed attempt reports `http.failure` and none of these; they go stale until the check
is up again. The body is read up to 1 MiB, as before, and kept for **body_contains**,
**json_values** and assertions. For a longer body, `http.content_bytes` is the length the
server declared (its `Content-Length`), or 1 MiB when it declared none. Only a check with
a `size` assertion reads further, up to 16 MiB, to count the body; past that the same
rule applies with 16 MiB.

### Assertions

**assertions** states what a good response looks like, one statement per line, with a
severity each:

```
name=expression
name=expression @warn
```

The name follows the rule for **json_values** names and must be unique across both
lists. The default severity is `crit`; `@warn` makes it a warning. At most 32 entries of
512 bytes. Examples:

```
ok=status == 200
fast=response_ms < 800 @warn
cert=cert_days > 14 @warn
no_error=body !contains "Internal Server Error"
version=json("$.version") matches "^2\\."
title=html("h1") == "Welcome"
cards=html("ul.products > li") count in 3..50
cache=header("Cache-Control") exists
redirect_free=redirects == 0
```

An expression is a **subject**, an **operator** and, except for `exists`, an operand: a
number, a range `a..b` or a JSON-style quoted string.

| Subject | What it is | Operators |
|---|---|---|
| `status`, `response_ms`, `ttfb_ms`, `size`, `redirects`, `cert_days` | the number of the reading of the same name (`size` is `http.content_bytes`, with the body counted up to 16 MiB) | `<` `<=` `>` `>=` `==` `!=` `in a..b` (inclusive) |
| `html("selector") count` | how many elements match | the same |
| `cert_issuer`, `body` | the certificate issuer; the first 1 MiB of the body as text | `==` `!=` `contains` `!contains` `matches` `!matches` |
| `header("Name")` | the final response's header, name without regard to case, several values joined with ", " | text operators, and `exists` `!exists` |
| `json("$.path")` | the value at a JSONPath, as in **json_values** | text operators, and `exists` `!exists` |
| `html("selector")` | the text of the first matching element, whitespace collapsed | text operators, and `exists` `!exists` |

Details:

- `matches` uses regular expressions without backtracking constructs such as lookahead or
  backreferences. A pattern is at most 256 bytes and must not be too large once compiled
  (otherwise it is refused with "the pattern is too complex").
- A JSON string compares by its value, a number by its text, `true`, `false` and `null`
  as such. A JSON object or array is never equal to or containing anything; `exists`
  still passes. Several matches of a path are an error for the comparisons.
- When nothing is found, `exists` fails, `!exists` and `!=` pass, every other operator fails.
- `body`, `json`, `html` and `size` need `GET`; a check with `HEAD` is refused.

#### Selectors

`html(...)` takes a supported subset of CSS selectors: type names and `*`, `#id`, `.class`,
`[attr]`, `[attr="v"]` and the forms `~=` `^=` `$=` `*=`, and combinations of these.
Elements combine with four combinators: descendant (space), child (`>`), the element
directly after another at the same level (`+`) and any later element at the same level
(`~`). Groups are separated by commas.

The position and state helpers are `:first-child`, `:last-child`, `:only-child`,
`:nth-child()` and `:nth-last-child()` (counted from the end); `:first-of-type`,
`:last-of-type`, `:only-of-type`, `:nth-of-type()` and `:nth-last-of-type()`, which count
only elements with the same tag name; `:empty` (no child elements and no text); `:root`
(the page's top element); and `:not()`, which leaves out elements matching any of one or
more simple selectors separated by commas, such as `li:not(.ad, [hidden])`. The `nth`
forms take a number, `odd`, `even` or a pattern `An+B`: `2n+1` is every second element
starting with the first, `-n+3` the first three.

Examples:

```text
html("h2 + p") contains "In stock"
html("tr:nth-child(2n) td:last-child") count == 10
html("li:not(.ad)") count >= 5
```

Not supported, and refused when the check is saved with a message naming the part:
`:has`, `:is`, `:where`, `:nth-child(… of S)`, states such as `:hover`, `:checked` or
`:disabled`, `:lang`, `:dir`, `:link`, pseudo-elements, and combinators or another `:not`
inside `:not()`. At most 256 bytes, 8 compound selectors per group and 16 simple selectors
per compound; inside `:not()` every simple selector counts toward the 16, and the `:not`
itself as one more.

An agent used as a probing point reads the sibling combinators and the newer helpers
only once it runs the release that brought them. Until it is updated, it reports such an
assertion as not valid rather than judging it differently.

Tag and attribute names ignore case; attribute values, ids and classes are
case-sensitive.
Pulsix reads the page with a simple parser: it does not add `html`, `head` or `body`
that the page leaves out, and broken markup can group differently than in a browser.

#### Results

On the host page the assertions of a web check are listed in one table — name, result, what was seen — with the actions for each assertion in the row: **Ignore …**, **Rules** (the rules that judge it) and **Forget** once its readings are stale. They are not listed again among the check's other values.

Each assertion gives two readings with its name as the item:

| Reading | Value |
|---|---|
| `http.assertion` | `pass`, or the entry's severity (`warn` or `crit`) when it failed |
| `http.assertion_actual` | what was seen: a number as is, a text in quotes (at most 128 bytes), `absent` when the header, path or selector matched nothing, `(hidden)` for `Set-Cookie` |

Assertions are judged only when the check is up. A down check reports its failure reason
instead, and the assertion rows go stale until it is up again. An assertion that cannot be
judged is an error on its readings, not a failure. This happens when:

- the body is longer than 1 MiB and the statement needs the whole body (`!contains`,
  `!matches`, `!exists`, anything on `json` or `html`); `contains`, `matches` and
  `exists` still pass when they find what they look for in the first 1 MiB, and `==` and
  `!=` on `body` are still judged, since such a body equals no statement;
- the body's transfer broke off ("the response was cut short"): then `==` and `!=` on
  `body` cannot be judged either;
- `size` is asked of a body longer than 16 MiB whose server declared no length ("the
  response is larger than 16 MiB");
- the JSON or HTML cannot be read;
- `cert_days` or `cert_issuer` is asked of an `http://` URL;
- a limit is hit: "the selector took too much work", "the page is too complex to
  parse", "the pattern is too complex" or "the pattern takes too much work for this
  response".

#### Rules for assertions

Every organization has two rules on `http.assertion`: **Web assertion failed** (warn) and
**Web assertion failed (critical)**. They judge the `warn` and `crit` results, so a
failed assertion alerts with the severity you gave it, and the alert says which
statement failed and what was seen. Upgrading adds them to existing organizations.
Together with the five `<plugin>.up < 1` rules (one for each of `icmp`, `tcp`, `http`,
`tls`, `dns`) these are the seven rules that arrive with this feature. The `tcp`, `dns`
and `tls` checks have the same pair each (**TCP assertion failed**, **DNS assertion
failed**, **TLS assertion failed**, each with a *(critical)* twin); upgrading adds them
unless the organization already has a rule of that name.

#### Assertions on the TCP, DNS and TLS checks

The `tcp`, `dns` and `tls` checks take **assertions** too, with the same syntax, the same
`@warn` and the same results (`tcp.assertion` and `tcp.assertion_actual`, and likewise
for `dns` and `tls`). An assertion is only judged while the check is up; a check that is
down alerts through its *check down* rule. Each check has its own subjects:

| Check | Subject | What it is |
|---|---|---|
| `tcp` | `connect_ms` | Time to connect |
| | `response_ms` | Time until the first line of the reply arrived, counted from the start of the connection |
| | `response` | The first line the server sends (after **send**, if set) |
| `dns` | `resolve_ms` | Time the lookup took |
| | `answer_count` | Number of answers |
| | `answers` | All answers, sorted and joined with ", "; names in lower case without the trailing dot, text records as received |
| | `answer("value")` | With `exists` or `!exists` only: whether one answer equals the value, compared like **expect** (case and trailing dot ignored, IPv6 spellings equal) |
| `tls` | `handshake_ms` | The handshake alone, without connecting |
| | `cert_valid` | 1 when the chain verifies |
| | `cert_days` | Days until the certificate expires |
| | `cert_issuer`, `cert_subject` | Who issued it and whom it is for, as shown: the common name, else the organization, else the full name, cleaned and cut to 128 bytes — so `==` against a longer name never holds |
| | `cert_sans` | The names in the certificate, joined with ", " |
| | `version` | `1.0`, `1.1`, `1.2` or `1.3` |
| | `cipher` | The cipher suite's standard name |

```
ssh=response matches "^SSH-2\.0"
fast=connect_ms < 200 @warn
ip=answer("192.0.2.1") exists
two=answer_count >= 2
modern=version >= 1.2
renew=cert_days > 21 @warn
```

A `tcp` check with assertions on the reply waits for the first line (or the **expect**
text) and stops reading there; if nothing arrives, a `response_ms` limit fails and shows
*absent*.

An agent used as a probing point needs the release that brought these assertions.
Pulsix notices an older agent when it has answered twice without evaluating them,
counting only answers from about half an hour after the assertions were set or
changed (or after the Pulsix server started), so an agent that simply has not received
the change yet is never blamed. It then shows each such assertion as *the vantage point
that answered did not evaluate this assertion; update its agent*. This applies to web
checks too.

## Planned

None of the following exists yet. It is listed so you can see where checks are going,
and so a plugin you are waiting for is not a surprise.

**On the host:** `inodes` as its own check, `process` by name or pattern, and
`heartbeat`.

**From outside the host:** multi-step `http` flows and page rendering; and running these checks from workers in other networks, confirming a failure
by an immediate second look from another place, and rules on a single location (agents
and the fail policy exist, see [Vantage points](#vantage-points)).

Rules now exist (see [Rules and states](/pulsix/user/rules-and-states/)), and every
new organization starts with a starter rule set covering `cpu`, `memory` and `disk` —
but that set is seeded, editable rows, not a default built into the plugin itself.
`service.state` has none on purpose. A future plugin shipping its own starter rule
the same way is planned but not a feature of the plugin mechanism today.
