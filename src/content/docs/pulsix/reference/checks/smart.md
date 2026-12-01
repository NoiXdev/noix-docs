---
title: SMART check
description: Reads each disk's own health data with smartctl, without waking disks that sleep.
sidebar:
  label: SMART
  order: 21
---

The SMART check reads the health data each disk keeps about itself: its own health
assessment, temperature, power-on hours, bad-sector counters and, for NVMe drives, wear and
spare capacity. Its plugin is `smart` and it runs on the host's own agent, which calls
`smartctl` from smartmontools for each disk. It is not set up for new organizations: you add
it where you want it. In the check form's plugin picker it is called *SMART disk health*.

## When to use it

- Learn that a disk is failing before it fails: its own health assessment, sectors it had to
  remap, sectors waiting to be remapped.
- Watch the wear and the remaining spare capacity of NVMe drives.
- Watch disk temperatures without waking disks that sleep.

The check only reads. It never starts a self-test, never changes a setting and never wakes a
disk that is asleep. Hardware RAID controllers are not read as such; the disks behind one are
read where the controller lets smartctl reach them (see [Disks behind a RAID
controller](#disks-behind-a-raid-controller)).

## Platforms

The check runs on Linux, macOS and Windows. Each needs smartmontools **7.0 or later**, which
you install on the host; older versions cannot report in the form the agent reads.

| System | Install | Where the agent looks for `smartctl` |
|---|---|---|
| Linux | The `smartmontools` package of your distribution | `/usr/sbin`, `/usr/local/sbin`, `/opt/homebrew/sbin`, `/opt/homebrew/bin`, `/usr/local/bin`, `/opt/local/sbin`, `/opt/local/bin`, then the agent's `PATH` |
| macOS | A copy in `/Library/PulsixAgent/bin`, or MacPorts (`sudo port install smartmontools`) — see [On a Mac](#on-a-mac) | `/Library/PulsixAgent/bin` first, then the same folders as on Linux |
| Windows | The installer from the smartmontools project, into its default folder | Only `smartmontools\bin\smartctl.exe` under the Program Files folder (`C:\Program Files\smartmontools\bin\smartctl.exe`). The agent does not search `PATH` on Windows, and runs only an `.exe` |

The agent looks again on every round, so a smartctl you install later is used from the next
round on, without restarting the agent. The agent runs smartctl as root (Linux, macOS) or
SYSTEM (Windows), which it needs to read the disks.

Without smartctl the check shows *collection failed* on `smart.devices` with "smartctl not
found; install smartmontools". A host without disks that report SMART data, such as most
virtual machines, shows *collection failed* too, so add the check only where there are real
disks.

### Only a smartctl that only administrators can change

Because the agent runs smartctl as root, it runs a copy only when only root can change it:
the file, every folder above it, and every link on the way and its target must belong to root,
and neither their group nor anyone else may write them. A folder a group may write, such as
one that belongs to root but lets the `admin` group write, is refused too, and so is a file on
a file system a user mounted. A copy that fails this is skipped, and the agent tries the next
location. If no other copy is found, the check reports, for example:

> smartctl at /opt/homebrew/sbin/smartctl is not safe to run as root (… is owned by uid 501,
> not by root); install it in a root-owned location

The part in brackets names the file or folder that failed and why: "owned by uid …, not by
root", "writable by group or others", or that it lies on a file system a user mounted.

On Linux the distribution's package is fine as it is. On older Debian systems with a
group-writable `/usr/local`, use the package or tighten that folder. This rule applies when
the agent runs as root, which is how it is installed on Linux and macOS. Windows does not
apply it; the Program Files folder is writable by administrators only.

### On a Mac

Homebrew's folders belong to the user who installed it, so its smartctl is refused. Copy it
into the agent's own helper folder, `/Library/PulsixAgent/bin`, which the agent's installer
creates for root. Run this from a shell of the user who owns Homebrew:

```sh
p="$(brew --prefix)/sbin/smartctl"; [ -e "$p" ] || p="$(brew --prefix)/bin/smartctl"
src="$(readlink -f "$p")"
otool -L "$src"   # should list only libraries under /usr/lib and /System
sudo install -o root -g wheel -m 755 "$src" /Library/PulsixAgent/bin/smartctl
```

Repeat it after updating smartmontools. MacPorts (`sudo port install smartmontools`)
installs into the root-owned `/opt/local` and needs no copy.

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
| `devices` | Devices (one per line, empty means every disk) | list (one entry per line in the form) | empty: every disk smartctl finds | At most 64 entries, each at most 255 bytes; each starts with `/dev/`, contains only letters, digits and `. _ / , : + @ -`, and has no `..` step |

**devices** replaces the search for disks: exactly the listed disks are read, each once, in
the order given. Empty means every disk `smartctl --scan` finds. The entries use smartctl's
own device names, also on Windows: `/dev/sda`, `/dev/nvme0`, `/dev/pd0`, `/dev/csmi0,1`.
A disk behind a RAID controller cannot be listed; leave **devices** empty to read those.

`smart.devices` on the host is reported whatever the list says.

### In the web interface

Add a check, pick *SMART disk health* in the plugin picker, and either leave **Devices**
empty to read every disk, or list the ones you want:

| Field | Value |
|---|---|
| Plugin | SMART disk health |
| Key | `smart` |
| Interval (seconds) | `300` |
| Devices | `/dev/sda`<br>`/dev/nvme0` |

### In agent.yaml

The check can also be defined on the host itself, in the agent's `agent.yaml`:

```yaml
checks:
  local-smart:
    plugin: smart
    interval_seconds: 300
    params:
      devices:
        - /dev/sda
        - /dev/nvme0
```

Leave out `params` to read every disk. The rules for local checks are on
[Checks: defined on the host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `smart.power_mode` | each disk (item = device path) | word: `active` or `standby` | `standby` while the disk sleeps and is left asleep, `active` once it answers with readings |
| `smart.passed` | each disk | 1 or 0 | 1 when the disk's own health assessment passes, 0 when it fails |
| `smart.temperature_celsius` | each disk | °C | The disk's temperature |
| `smart.power_on_hours` | each disk | hours | How long the disk has been powered on in its life |
| `smart.reallocated_sectors` | each disk | count | Sectors the disk has remapped (ATA attribute 5) |
| `smart.pending_sectors` | each disk | count | Sectors waiting to be remapped (ATA attribute 197) |
| `smart.offline_uncorrectable` | each disk | count | Sectors that could not be read or corrected (ATA attribute 198) |
| `smart.nvme_percentage_used` | each disk | % | The NVMe drive's estimate of its wear; it can pass 100 |
| `smart.nvme_available_spare_pct` | each disk | % | The NVMe drive's remaining spare capacity |
| `smart.nvme_media_errors` | each disk | count | Media and data integrity errors the NVMe drive has seen |
| `smart.devices` | the host | count | The number of disks the check reads: found by the search or listed in **devices**, without entries that could not be used |

- **Which readings a disk has.** A reading a disk does not offer is simply absent. The sector
  counters come from ATA (SATA) disks, the `smart.nvme_*` readings from NVMe drives.
  Temperature and power-on hours come from both.
- **A failing disk is a reading.** `smart.passed = 0` is a value, not a collection error, so a
  rule on it alerts like any other.
- **Disk names.** Each disk is an item named after its device path, such as `/dev/sda`.
- **Readings that stop.** If a disk stops stating a value it reported before (its temperature,
  say), or states it in a form the agent cannot read as a number or a flag, while it still
  reports others, that reading shows *collection failed* with "<reading> is no longer
  reported", for example "smart.temperature_celsius is no longer reported", instead of its last
  value. After 24 hours the agent stops reporting this error; the old value is then shown as
  *No longer reported*, is no longer judged, and is forgotten after the item expiry period.
  **Forget** on its row removes it at once (see [Forgetting an
  item](/pulsix/user/items/#forgetting-an-item)). A disk that sleeps or could not be read in a
  round is not affected. The agent keeps this memory only while it runs.
- Every disk the check reports is also a discovered item — see
  [Items](/pulsix/reference/checks/how-checks-work/#items).

### Sleeping disks

A disk that is asleep is not woken. While it sleeps, `smart.power_mode` reads `standby` and
the disk reports nothing else. Its other readings wait: they keep their last state (shown as
*waiting while standby*), do not turn *stale*, and their alerts stay exactly as they were. The
host keeps its state, and the disk is not forgotten however long it sleeps. When the disk
wakes, the first new readings decide. Deleting or switching off the rule that judged a waiting
reading still resolves its alert at once. More on held readings is on
[How checks work](/pulsix/reference/checks/how-checks-work/#items).

An agent from before `smart.power_mode` reports nothing for a sleeping disk, so its readings
turn *stale* and the host *unknown* until the disk wakes. Update the agent on hosts whose disks
spin down.

### Disks behind a RAID controller

When the search finds disks behind a RAID controller (smartctl device types `megaraid`,
`sat+megaraid`, `cciss`, `3ware`, `areca`, `aacraid`, `sssraid` or `hpt`), several disks share
one device path. Each is then named `<device> [<type>]`, for example `/dev/sda [megaraid,0]`
and `/dev/sda [megaraid,1]`. These disks are found only by the search, so leave **devices**
empty on such hosts.

### Time limits

At most four disks are read at once, each within 20 seconds, the whole check within 60
seconds. A disk that is not done by then shows *collection failed*. If a smartctl run does not
end when it is stopped (a disk that hangs), the agent starts no new run on that disk until the
old one has ended. smartctl's output is read up to 1 MiB per disk.

## Default rules

No default rules. Example rules:

- `smart.passed == 0` — a disk's own health assessment fails.
- `smart.reallocated_sectors > 0` — a disk has started to remap bad sectors.
- `smart.pending_sectors > 0` — a disk has sectors it could not read and waits to remap.
- `smart.nvme_available_spare_pct < 10` — an NVMe drive is running out of spare capacity.
- `smart.temperature_celsius > 55` — a disk is running hot.

## Errors

Problems that concern no single disk show as *collection failed* on `smart.devices`, and the
next good round replaces them with the count:

| Text | Meaning and what to do |
|---|---|
| "smartctl not found; install smartmontools" | Install smartmontools (see [Platforms](#platforms)). The next round finds it. |
| "smartctl at … is not safe to run as root (…); install it in a root-owned location" | The only smartctl found can be changed by someone other than root. See [Only a smartctl that only administrators can change](#only-a-smartctl-that-only-administrators-can-change). |
| "smart: smartctl --scan found no devices" | The search found no disk. |
| "smart: smartctl --scan failed (exit status …)" or "smart: smartctl --scan did not return JSON (exit status …)" | The search itself failed. A smartctl older than 7.0 adds "smartmontools 7.0 or later is needed". |
| "smart: device "…" cannot be queried: …" | A **devices** entry could not be used. When every entry fails, the reasons show here. |
| "smart: no device with SMART data" | At least one disk answered without SMART readings, no other disk has any and none is asleep — as on most virtual machines and USB sticks. |

If every disk failed to answer, `smart.devices` still shows the number of disks, and each disk
shows its own error. A disk's own error shows on its `smart.passed`:

| Text | Meaning |
|---|---|
| "smart: /dev/sda: smartctl could not open the device (exit status …)" | The path names no disk smartctl can open. smartctl's own message follows where it gave one. |
| "smart: /dev/sda: smartctl refused the command line (exit status …)" | smartctl did not accept the device name or type. |
| "smart: /dev/sda: smartctl did not return JSON (exit status …)" | smartctl printed something the agent cannot read. With a smartctl older than 7.0 the text adds "smartmontools 7.0 or later is needed". |
| "smart: /dev/sda: smartctl did not answer within 20s" | The disk did not answer in time. |
| "smart: /dev/sda: no answer within the check's 1m0s time limit" | The whole check ran out of time before this disk was done. |
| "smart: /dev/sda: an earlier smartctl run that was stopped has not exited yet" | A run on this disk hangs; see [Time limits](#time-limits). |
| "smart: /dev/sda: smartctl output exceeds 1 MiB" | smartctl printed more than the agent reads. |

Smaller problems are written to the agent's log instead, at most once an hour while they stay
the same: a disk from the search whose name or device type cannot be used, two disks from the
search that would get the same name, and a value in smartctl's output that is not a number or
flag where one was expected.

How *collection failed* and partial failures work in general is on
[How checks work](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**A file server with spinning disks.** Add a `smart` check with **Devices** empty and an
interval of 5 minutes to the host. Add rules `smart.passed == 0` (*crit*) and
`smart.reallocated_sectors > 0` (*warn*). Disks that spin down read `standby` while they
sleep, and their alerts wait until they wake.

**A laptop or workstation with an NVMe drive.** List `/dev/nvme0` in **Devices** and add a
rule `smart.nvme_percentage_used >= 90` (*warn*) to hear about wear before the drive reaches
its rated endurance.

**Defined on the host.**

```yaml
checks:
  local-smart:
    plugin: smart
    interval_seconds: 600
```

## Related pages

- [Watching hardware](/pulsix/user/monitoring/#watching-hardware)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Platforms](/pulsix/reference/checks/platforms/)
- [Temperature check](/pulsix/reference/checks/temperature/)
- [RAID check](/pulsix/reference/checks/raid/)
- [ZFS check](/pulsix/reference/checks/zfs/)
- [Items and decisions](/pulsix/user/items/)
