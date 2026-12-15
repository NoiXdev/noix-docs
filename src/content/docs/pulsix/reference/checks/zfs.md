---
title: ZFS check
description: Watches the health, space, errors and scrubs of ZFS pools on Linux.
sidebar:
  label: ZFS
  order: 23
---

The ZFS check watches the ZFS pools on a Linux host: each pool's health, how full it is, its
read, write and checksum errors, files with permanent errors, disks that are not healthy, a
running scrub or resilver, and how long ago the pool was last scrubbed. Its plugin is `zfs`
and it runs on the host's own agent. It is not set up for new organizations: you add it where
you want it. In the check form's plugin picker it is called *ZFS pools*.

## When to use it

- Learn that a pool is degraded or faulted, or that a disk in it is not healthy.
- See errors and files with permanent data errors as soon as ZFS counts them.
- Make sure every pool is scrubbed regularly.
- Watch a backup pool that is imported only now and then, without false alarms while it is
  away.

Pulsix only reads. It never starts or stops a scrub, imports, exports or changes a pool.

## Platforms

Linux only. The host needs the ZFS kernel module loaded and the OpenZFS command line tools
`zpool` and `zfs`. The agent looks for them in `/usr/sbin`, `/sbin` and `/usr/local/sbin`,
then on its `PATH`, on every round, so tools you install later are used from the next round
on, without restarting the agent.

A host without ZFS is not an error: without the module, or with the module but without the
tools, `zfs.pools` reads 0.

On macOS and Windows the check shows *collection failed* on `zfs.pools` with "zfs: not
supported on this platform".

### Only tools that only root can change

The agent runs `zpool` and `zfs` as root, so, like `smartctl`, it runs a copy only when the
file, every folder above it and every link on the way belong to root and neither their group
nor anyone else can write them. A copy that fails this is skipped. A ZFS tool found only in an
unsafe place makes the check report an error rather than "no pools", for example "zfs: zpool
list: zpool at /usr/local/sbin/zpool is not safe to run as root (…); install it in a
root-owned location". The tools of your distribution's ZFS packages are fine as they are. The
rule is explained in full on the [SMART check](/pulsix/reference/checks/smart/#only-a-smartctl-that-only-administrators-can-change)
page.

An agent from before these hardware checks existed does not run them: they show no readings
on the host page until the agent is updated, while its other checks keep running (see
[Older agents](/pulsix/reference/checks/how-checks-work/#older-agents)).

See [Platforms](/pulsix/reference/checks/platforms/) for every plugin side by side.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding, on or off)
are described on [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `pools` | Pools (one per line, empty means every pool) | list (one entry per line in the form) | empty: every imported pool | At most 64 entries, each non-empty, at most 255 bytes, no control characters |
| `optional_pools` | Optional pools (one per line) | list (one entry per line in the form) | empty | At most 64 entries, each non-empty, at most 255 bytes, no control characters |

**pools** limits the check to the pools you list. Empty means every imported pool. A pool
listed in **pools** that is not imported reads `zfs.state = MISSING`.

**optional_pools** lists pools that are imported only now and then, such as a backup pool on
a USB disk. While such a pool is exported it reads `zfs.state = EXPORTED` instead of
`MISSING`, also when it is in both lists. **optional_pools** does not narrow the check: with
**pools** empty, every imported pool is still reported, and the optional ones besides.

`zfs.pools` on the host is reported whatever the lists say.

### Pools that are away

A pool that reads `EXPORTED` or `MISSING` reports nothing else. Its other readings wait, as a
sleeping disk's do: they keep their last state and alerts (shown as *waiting while EXPORTED*
or *waiting while MISSING*), do not turn *stale*, and the host keeps its state. Once the pool
is imported again, the first new readings decide. A rule on `zfs.state` still reports a
`MISSING` pool.

- A pool counts as exported only after `zpool export`. A disk pulled while its pool is still
  imported leaves the pool `UNAVAIL` or `SUSPENDED`, which a rule on `zfs.state` reports, so
  export the pool before you unplug it.
- A pool that is exported and in neither list simply stops reporting: its readings turn
  *stale* and the host *unknown* until it is imported again. Put such pools in
  **optional_pools**. The same happens to a pool you take out of **optional_pools** while it
  is exported.
- When ZFS or its tools are missing from the host altogether, or `zpool list` fails, no pool
  reads `EXPORTED` or `MISSING`.

More on held readings is on [How checks work](/pulsix/reference/checks/how-checks-work/#items).

### In the web interface

Add a check, pick *ZFS pools* in the plugin picker, and fill in:

| Field | Value |
|---|---|
| Plugin | ZFS pools |
| Key | `zfs` |
| Pools | (empty: every imported pool) |
| Optional pools | `backup` |

### In agent.yaml

The check can also be defined on the host itself, in the agent's `agent.yaml`:

```yaml
checks:
  local-zfs:
    plugin: zfs
    interval_seconds: 300
    params:
      pools:
        - tank
        - rpool
      optional_pools:
        - backup
```

Leave out `params` to watch every imported pool. The rules for local checks are on
[Checks: defined on the host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).
An agent from before **optional_pools** existed refuses a local check that sets it, and does
not report the pools listed only there; update the agent before you move a pool from
**pools** to **optional_pools** (see [Older agents](/pulsix/reference/checks/how-checks-work/#older-agents)).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `zfs.state` | each pool (item = pool name) | word: `ONLINE`, `DEGRADED`, `FAULTED`, `OFFLINE`, `UNAVAIL`, `REMOVED` or `SUSPENDED` as ZFS reports it; `EXPORTED` or `MISSING` for a listed pool that is not imported | The pool's health |
| `zfs.capacity_pct` | each pool | % | How full the pool is |
| `zfs.size_bytes` | each pool | bytes | The pool's size |
| `zfs.free_bytes` | each pool | bytes | The pool's free space |
| `zfs.fragmentation_pct` | each pool | % | Free-space fragmentation; not reported where ZFS prints none |
| `zfs.errors_read` | each pool | count | Read errors, added up over the pool, its groups of disks and its disks |
| `zfs.errors_write` | each pool | count | Write errors, added up the same way |
| `zfs.errors_checksum` | each pool | count | Checksum errors, added up the same way |
| `zfs.data_errors` | each pool | count | Files with permanent data errors |
| `zfs.devices_unhealthy` | each pool | count | Disks that are not `ONLINE` |
| `zfs.scan` | each pool | word: `none`, `scrub`, `resilver` or `scrub_paused` | What the pool is doing |
| `zfs.scan_pct` | each pool | % | Progress of the running scrub or resilver; 100 when none runs |
| `zfs.scrub_age_days` | each pool | days, with fractions | Time since the pool was last scrubbed; see [How the scrub age is counted](#how-the-scrub-age-is-counted) |
| `zfs.pools` | the host | count | The number of imported pools reported, after the **pools** list. `EXPORTED` and `MISSING` pools are not counted |

- **Errors.** Each row of the pool's layout counts its own errors, so the check adds up every
  row: the pool, its groups of disks, its disks, and the log, cache, special and dedup
  devices. Spares carry no counters.
- **Unhealthy disks.** `zfs.devices_unhealthy` counts the disks, not the groups above them,
  that are not `ONLINE`. Spares waiting for work are not counted; a spare that stands in for
  a disk counts where it stands in.
- **Scans.** A rebuild after replacing a disk counts as a `resilver`, and a resilver wins
  over a scrub when both are listed. An error scrub (`zpool scrub -e`) reads `scrub` while it
  runs and `scrub_paused` while it is paused. `zfs.scan_pct` reads 0 for a scan that has just
  started and for a paused scrub that states no progress.
- **Fragmentation.** A pool without ZFS's space map histogram feature never reports
  `zfs.fragmentation_pct`. A pool that becomes unavailable stops reporting it, and its last
  value turns *stale*.
- Every pool the check reports is also a discovered item — see
  [Items](/pulsix/reference/checks/how-checks-work/#items).

## How the scrub age is counted

While no scrub runs, `zfs.scrub_age_days` is the time since the last scrub finished. While a
scrub runs or is paused it is the time since that scrub started, so a routine monthly scrub
does not make the pool look neglected.

After a resilver, a cancelled scrub or an error scrub, which are not full scrubs, the agent
keeps the last finished scrub it saw. A pool that has never been scrubbed, or whose last scrub
the agent has not seen, counts from the day the pool was created, so a pool that was never
scrubbed is not an error. Only when the age would count from the creation date of a pool that
is not `ONLINE` or `DEGRADED` does it show *collection failed*, because that date is not read
then.

The agent remembers the last scrub only while it runs: after an agent restart the age counts
from the pool's creation (or from a running scrub's start) until the next scrub finishes. A
pool that is re-created under the same name starts counting again. A date in the future, after
the clock was moved back, reads 0.

## Default rules

No default rules. Example rules:

- `zfs.state != "ONLINE" and zfs.state != "EXPORTED"` — a pool is degraded, faulted, missing
  or otherwise not healthy; a pool in **optional_pools** that is exported is fine.
- `zfs.devices_unhealthy > 0` — a disk in a pool is not healthy.
- `zfs.data_errors > 0` — a pool has files with permanent data errors.
- `zfs.errors_checksum > 0` — a pool has seen checksum errors.
- `zfs.capacity_pct >= 80` — a pool is getting full.
- `zfs.scrub_age_days > 35` — a pool has not been scrubbed for five weeks.

## Errors

The agent calls `zpool list`, then `zpool status`, and only for pools whose scrub age counts
from their creation, `zfs get`. Each call gets 30 seconds and up to 1 MiB of output, the whole
check 60 seconds. Error texts quote at most the first line of the tool's own message, cut to
256 bytes.

- **`zpool list` fails** (an error, a timeout, too much output): `zfs.pools` shows *collection
  failed*, for example "zfs: zpool list did not answer within 30s" or "zfs: zpool list: exit
  status 1: …". Nothing else is reported, so the pools' readings turn *stale* and the host
  *unknown*.
- **`zpool status` fails:** each pool keeps its state, size, free space, capacity and
  fragmentation, and every other reading shows *collection failed* with the reason. A pool
  that disappeared between the two calls shows "zfs: pool tank: missing from zpool status".
- **A pool is unavailable:** its size, free space and capacity show *collection failed* with
  "zfs: pool tank: zpool list prints no size (the pool is unavailable)" (or *free space*,
  *capacity*).
- **The scrub age cannot be counted:** for a pool that is not `ONLINE` or `DEGRADED` and would
  count from its creation, "zfs: pool tank: pool is FAULTED: creation time not read"; when
  `zfs get` fails, its reason on the pools it gave no date for.
- **Output the agent does not recognise:** for example "zfs: pool tank: unrecognized scan
  line "…"" on `zfs.scan`, `zfs.scan_pct` and, unless a finished scrub is named,
  `zfs.scrub_age_days`. Only the affected readings fail; the rest keep their values.
- **A hanging tool:** if a run does not end when it is stopped (a suspended pool), the agent
  starts no new run with the same arguments until it has ended, and reports "… an earlier run
  that was stopped has not exited yet".
- **"zfs: not supported on this platform"** on `zfs.pools`: the host is not Linux.

A pool name longer than 512 bytes or containing a control character is not reported; this is
written to the agent's log. How *collection failed* and partial failures work in general is on
[How checks work](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**A file server with a backup pool on a USB disk.** Add a `zfs` check with **Pools** empty
and **Optional pools** `backup`, and the rule `zfs.state != "ONLINE" and zfs.state !=
"EXPORTED"` (*crit*). While the backup disk is away, `backup` reads `EXPORTED` and its other
readings wait. Export the pool with `zpool export backup` before you unplug the disk.

**Scrubs are running.** Add `zfs.scrub_age_days > 35` (*warn*) to hear about a pool whose
monthly scrub did not run. A scrub in progress counts as fresh.

**Defined on the host.**

```yaml
checks:
  local-zfs:
    plugin: zfs
    interval_seconds: 300
    params:
      optional_pools: [backup]
```

## Related pages

- [Watching hardware](/pulsix/user/monitoring/#watching-hardware)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Platforms](/pulsix/reference/checks/platforms/)
- [SMART check](/pulsix/reference/checks/smart/)
- [RAID check](/pulsix/reference/checks/raid/)
