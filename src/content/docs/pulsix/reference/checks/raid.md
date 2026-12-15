---
title: RAID check
description: Watches the state, members and rebuild progress of Linux software RAID arrays.
sidebar:
  label: RAID
  order: 22
---

The RAID check watches Linux software RAID (md) arrays, the kind `mdadm` sets up: each
array's state, how many members it has, how many work and how many failed, and the progress
of a rebuild or check. Its plugin is `raid` and it runs on the host's own agent. It is not set
up for new organizations: you add it where you want it. In the check form's plugin picker it
is called *RAID arrays*.

## When to use it

- Learn that an array lost a member and runs without redundancy.
- Follow a rebuild after a disk was replaced or a hot spare took over.
- Notice an array that disappeared or does not run.

The check only reads the kernel's status. It never starts, stops or repairs an array.
Hardware RAID controllers are not read by this check; their disks are visible through the
[SMART check](/pulsix/reference/checks/smart/) where the controller allows it. ZFS pools are
read by the [ZFS check](/pulsix/reference/checks/zfs/).

## Platforms

Linux only. The agent reads the kernel's RAID status file, `/proc/mdstat`; the `mdadm`
program itself is not needed, and nothing else has to be installed. A Linux host without
software RAID (no md driver loaded) is not an error: `raid.arrays` reads 0.

On macOS and Windows the check shows *collection failed* on `raid.arrays` with "raid: not
supported on this platform".

An agent from before these hardware checks existed does not run them: they show no readings
on the host page until the agent is updated, while its other checks keep running (see
[Older agents](/pulsix/reference/checks/how-checks-work/#older-agents)).

Intel RST/VROC and DDF containers (arrays whose metadata a firmware RAID manages) are skipped
themselves; the arrays inside them are reported like any other. See
[Platforms](/pulsix/reference/checks/platforms/) for every plugin side by side.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding, on or off)
are described on [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `arrays` | Arrays (one per line, empty means every array) | list (one entry per line in the form) | empty: every array | At most 64 entries, each non-empty, at most 255 bytes, no control characters |

**arrays** limits the check to the arrays you list, by their kernel names such as `md0` or
`md127`. Empty means every array. A listed array the host does not have is simply not reported;
`raid.arrays` counts the ones that are. `raid.arrays` on the host is reported whatever the list
says.

### In the web interface

Add a check, pick *RAID arrays* in the plugin picker, and either leave **Arrays** empty or
list the arrays you want:

| Field | Value |
|---|---|
| Plugin | RAID arrays |
| Key | `raid` |
| Arrays | `md0`<br>`md1` |

### In agent.yaml

The check can also be defined on the host itself, in the agent's `agent.yaml`:

```yaml
checks:
  local-raid:
    plugin: raid
    interval_seconds: 60
    params:
      arrays:
        - md0
        - md1
```

Leave out `params` to watch every array. The rules for local checks are on
[Checks: defined on the host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `raid.state` | each array (item = array name, such as `md0`) | word: `clean`, `degraded`, `resyncing`, `recovering`, `checking`, `reshaping` or `inactive` | The array's state; see below |
| `raid.devices_total` | each array | count | The members the array is built for |
| `raid.devices_active` | each array | count | The members that work |
| `raid.devices_failed` | each array | count | The members marked as failed |
| `raid.sync_pct` | each array | % | Progress of a running rebuild, resync, check or reshape; 0 while one waits to start; 100 when none runs |
| `raid.arrays` | the host | count | The number of arrays reported, after the **arrays** list |

Every reading is reported on every round, so none turns *stale* between rebuilds.

### What the state means

| `raid.state` | Meaning |
|---|---|
| `clean` | Every member works and nothing runs |
| `degraded` | A member is missing or failed, and no rebuild runs. A failed spare also makes the array `degraded`, even when every slot is up |
| `resyncing` | The array is bringing its members in line, for example after an unclean shutdown |
| `recovering` | Degraded and rebuilding: a member is being rebuilt, for example after a hot spare took over from a failed disk |
| `checking` | A check or repair of the array runs |
| `reshaping` | The array is being reshaped, for example grown by a member |
| `inactive` | The kernel knows the array but does not run it, for example because it is only partly assembled |

`inactive` wins over everything else. Otherwise a running rebuild, resync, check or reshape
names the state, also while it waits to start, so a degraded array that is rebuilding reads
`recovering`, not `degraded`. To catch that case too, watch `raid.devices_failed` as well as
`raid.state`. Arrays without redundancy (RAID 0, linear) are `clean` unless they are inactive
or a member failed.

### How the members are counted

`raid.devices_total` and `raid.devices_active` are the two numbers the kernel prints as
`[total/working]`. Where it prints none (RAID 0, linear and inactive arrays),
`raid.devices_total` is the number of members and `raid.devices_active` the members that are
neither failed nor spare. `raid.devices_failed` counts the members marked as failed. Spares
count as neither active nor failed, and write-mostly members count as normal members.

Every array the check reports is also a discovered item — see
[Items](/pulsix/reference/checks/how-checks-work/#items).

## Default rules

No default rules. Example rules:

- `raid.state == "degraded"` — an array has lost a member.
- `raid.devices_failed > 0` — an array has a failed member, also while it rebuilds.
- `raid.state == "inactive"` — an array is known but not running.
- `raid.arrays < 2` — fewer arrays than the host should have (set the number to yours).

## Errors

| Where | Text | What to do |
|---|---|---|
| `raid.arrays` | "raid: not supported on this platform" | The host is not Linux. Remove the check from it. |
| `raid.arrays` | "raid: …" with the reason `/proc/mdstat` could not be read | Rare; the file exists but cannot be read. |

A missing `/proc/mdstat` is not an error: the host has no software RAID and `raid.arrays`
reads 0. Lines in the file that the agent does not recognise are ignored, so a newer kernel
that adds fields does not break the check. An array name longer than 512 bytes or containing a
control character is not reported; this is written to the agent's log.

How *collection failed* works in general is on
[How checks work](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**A server with two mirrors.** Add a `raid` check with **Arrays** empty, and the rules
`raid.state == "degraded"` (*crit*) and `raid.devices_failed > 0` (*warn*). When a disk
fails and a hot spare takes over, `raid.state` reads `recovering` and `raid.sync_pct` climbs
to 100 while `raid.devices_failed` stays at 1 until the failed disk is removed from the array.

**Notice a missing array.** With two arrays on the host, add `raid.arrays < 2` (*warn*): it
fires when one is no longer assembled.

**Defined on the host.**

```yaml
checks:
  local-raid:
    plugin: raid
```

## Related pages

- [Watching hardware](/pulsix/user/monitoring/#watching-hardware)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Platforms](/pulsix/reference/checks/platforms/)
- [SMART check](/pulsix/reference/checks/smart/)
- [ZFS check](/pulsix/reference/checks/zfs/)
