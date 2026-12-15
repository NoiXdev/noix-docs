---
title: Disk check
description: The disk check reports how full each of the host's filesystems is.
sidebar:
  label: Disk
  order: 12
---

The disk check reports, for each mounted filesystem, the share of space in use, the free
space and the share of inodes in use. Its plugin is `disk`, and it runs on the host's own
agent. Every new organization starts with it, checking every 5 minutes, on every mount
the host has. In the check form's plugin picker it is called *Disk*.

## When to use it

- To raise an alert before a filesystem fills up. The starter rules already do this for
  every mount of every host.
- To watch one particular mount more often, or one the check leaves out by default, such
  as a `tmpfs`.

The check only reads. It does not show what takes the space.

## Platforms

| System | Mounts found by default | Inode reading |
|---|---|---|
| Linux | Every real filesystem, network shares (NFS, SMB/CIFS) and ZFS included; see [Which mounts are found](#which-mounts-are-found) | yes |
| macOS | `/`, `/System/Volumes/Data` and the volumes mounted under `/Volumes` | yes |
| Windows | Local fixed drives, such as `C:`. Removable drives, network drives and CD/DVD drives are left out | no: `disk.inodes_used_pct` is not reported |

On Windows the item is the drive letter with its colon, for example `C:`. A rule on
`disk.inodes_used_pct` has nothing to judge on a Windows host. Nothing needs to be
installed.

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `mounts` | Mounts (one per line, empty means every mount) | list (one entry per line in the form) | empty: every mount the host has, see below | mount points; no entry may be empty or only spaces |

#### mounts

- **Empty** (the default) means every mount the agent finds, with the rules in [Which
  mounts are found](#which-mounts-are-found).
- **A list** means exactly those mounts, whatever their kind, so a `tmpfs` or a network
  drive named here is watched even though it would be left out by default. Write the
  mount point as the system shows it: `/var` on Linux and macOS, `D:` on Windows.
- A listed mount that does not exist, or cannot be read, shows *collection failed* for
  that mount; the other mounts keep reporting.
- A mount point longer than 512 bytes, or containing a tab, line break or other control
  character, is never reported. Listed, it produces no reading at all; the agent only
  notes it in its own log.

### Which mounts are found

Without a **mounts** list, the check reports each mount point once, in this way:

- **Linux:** every mounted filesystem except
  - temporary and image filesystems: `tmpfs`, `devtmpfs`, `ramfs`, `overlay`,
    `squashfs` (for example snap packages) and `erofs`;
  - the system's own views: `proc`, `sysfs`, control groups (`cgroup`, `cgroup2`),
    container network namespaces (`nsfs`), `devpts`, `mqueue`, `debugfs`, `tracefs`,
    `securityfs`, `pstore`, `bpf`, `configfs`, `fusectl`, `binfmt_misc`, `hugetlbfs`,
    `rpc_pipefs`, `autofs`, `efivarfs`, `selinuxfs`, `nfsd`, and the views LXC gives a
    container (`fuse.lxcfs`);
  - whatever container runtimes mount under `/run/docker`, `/run/containerd`,
    `/var/lib/containerd`, `/var/lib/kubelet/pods` and `/run/netns`.

  ZFS datasets, NFS and SMB/CIFS shares are reported. `/var/lib/docker` on a partition
  of its own is reported too; the container layers mounted below it are `overlay` and
  left out.
- **macOS:** `/`, `/System/Volumes/Data` (where your data lives) and every volume under
  `/Volumes`, such as external disks and mounted network shares. The other system
  volumes under `/System/Volumes` share their space with `/` and are left out, as are
  `devfs`, `autofs`, `nullfs` and the temporary filesystems above.
- **Windows:** fixed drives only.

### In the web interface

To watch two data mounts every minute on a database group, add a check:

- **Plugin:** *Disk*
- **Key:** `disk-data`
- **Mounts:**
  ```
  /srv/data
  /srv/wal
  ```
- **Interval (seconds):** `60`
- **Binds to:** the group

With a key of its own, this check runs next to the `disk` check every organization starts
with. Give it the key `disk` instead, and it replaces that check on the group's hosts, which
then report only the two listed mounts.

### In agent.yaml

```yaml
checks:
  local-data-disk:
    plugin: disk
    interval_seconds: 300
    params:
      mounts:
        - /srv/data
        - /srv/wal
```

To watch every mount, leave `params` out. Do not write `mounts: []`: an empty list names
no mount, so the check reports nothing. The rules for checks on the host are in [Agent
configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `disk.used_pct` | each mount (item = mount point, `C:` on Windows) | % (number) | Share of the filesystem's space in use |
| `disk.free_bytes` | each mount | bytes (number) | Free space left on the filesystem |
| `disk.inodes_used_pct` | each mount | % (number) | Share of the filesystem's inodes (file entries) in use. Not on Windows |

- Each mount is read on its own. A mount that has disappeared shows *collection failed*
  for its own readings while every other mount keeps reporting.
- A mount that is unmounted while the check reports every mount is no longer found; its
  item becomes stale (see [Items](/pulsix/reference/checks/how-checks-work/#items)).
- Each mount is also a discovered item, which can be ignored without stopping its
  readings; see [Items and decisions](/pulsix/user/items/).

## Default rules

| Rule | Condition | Clears | Severity |
|---|---|---|---|
| Disk usage warning | `disk.used_pct >= 85` | below 80 | warn |
| Disk usage critical | `disk.used_pct >= 95` | below 90 | crit |

Both judge every mount and have no duration. You can change thresholds, clear values,
durations and whether they are on; see [Starter
rules](/pulsix/user/rules-and-states/#starter-rules). There is no rule on inodes.

## Errors

A mount that cannot be read shows *collection failed* on its three readings with the
reason `disk: mount "/srv/data": …`, followed by what the system answered, for example
that there is no such file or directory. Check that the mount point is spelled right and
mounted, and that the agent may read it.

If the host's list of mounts cannot be read at all, the check reports nothing that round;
the agent notes the reason in its own log. See [When a reading cannot be
taken](/pulsix/reference/checks/how-checks-work/#when-a-reading-cannot-be-taken).

## Examples

**Running out of inodes.** Many small files can fill a filesystem's inodes while space is
left. An expression rule with severity *warn*:

```
disk.inodes_used_pct >= 90
```

**Less than 5 GB left, whatever the size.** A form rule on `disk.free_bytes` below
`5000000000`, severity *crit*. On large filesystems this catches what a percentage
threshold reaches too late.

**Filling up fast.** An expression rule that matches when a mount loses more than 1 GB an
hour:

```
rate(disk.free_bytes, 1h) < -277777
```

(`rate` is per second: 1 000 000 000 bytes ÷ 3600 s ≈ 277 777.)

## Related pages

- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [ZFS check](/pulsix/reference/checks/zfs/)
- [SMART check](/pulsix/reference/checks/smart/)
- [Items and decisions](/pulsix/user/items/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Monitoring groups](/pulsix/user/monitoring/#monitoring-groups)
