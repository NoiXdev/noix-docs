---
title: Platforms
description: Which checks run on Linux, macOS and Windows hosts, and what differs between the systems.
sidebar:
  label: Platforms
  order: 2
---

The agent runs on Linux, macOS and Windows. Most checks work on all three; a few read
something only one system has. A check that cannot run on a host's system shows
*collection failed* there, for example "raid: not supported on this platform", so bind it
only to the hosts it applies to, for example through a [monitoring
group](/pulsix/user/monitoring/#monitoring-groups) with a selector such as `os = linux`.

The checks from the Pulsix server (`icmp`, `tcp`, `http`, `tls`, `dns`, `snmp`) do not
run on the checked host at all, so its system does not matter; see [Checks from the
Pulsix server](/pulsix/reference/checks/server-checks/).

## Agent checks

| Check | Linux | macOS | Windows | What differs |
|---|---|---|---|---|
| [`cpu`](/pulsix/reference/checks/cpu/) | yes | yes | yes | Windows has no load averages: only `cpu.used_pct` |
| [`memory`](/pulsix/reference/checks/memory/) | yes | yes | yes | — |
| [`disk`](/pulsix/reference/checks/disk/) | yes | yes | yes | Windows finds fixed drives only (items such as `C:`) and has no inode usage; macOS finds `/`, `/System/Volumes/Data` and the volumes under `/Volumes` |
| [`network`](/pulsix/reference/checks/network/) | yes | yes | yes | Which virtual interfaces are left out by default |
| [`uptime`](/pulsix/reference/checks/uptime/) | yes | yes | yes | — |
| [`service`](/pulsix/reference/checks/service/) | systemd units | launchd labels of system-wide services | service names | What a name means; see [Writing the names](/pulsix/reference/checks/service/#writing-the-names) |
| [`temperature`](/pulsix/reference/checks/temperature/) | yes | yes | yes | Only Linux sensors report their own high and critical limits; Windows needs ACPI thermal zones, which many machines lack |
| [`smart`](/pulsix/reference/checks/smart/) | yes | yes | yes | Needs smartmontools 7.0 or later; on macOS a copy only root can change ([On a Mac](/pulsix/reference/checks/smart/#on-a-mac)); on Windows only the copy under Program Files |
| [`raid`](/pulsix/reference/checks/raid/) | yes | — | — | Linux software RAID only |
| [`zfs`](/pulsix/reference/checks/zfs/) | yes | — | — | Needs the OpenZFS tools |
| [`docker`](/pulsix/reference/checks/docker/) | yes | yes | yes | Docker Desktop on macOS may need the socket path set; Windows containers report no `docker.memory_percent` |
| [`proxmox`](/pulsix/reference/checks/proxmox/) | Proxmox VE nodes | — | — | Any other host reads "not a Proxmox VE node" |
| [`postgres`](/pulsix/reference/checks/postgres/) | yes | yes | yes | A Unix socket on Linux and macOS only |
| [`mysql`](/pulsix/reference/checks/mysql/) | yes | yes | yes | A Unix socket on Linux and macOS; a named pipe on Windows only |
| [`redis`](/pulsix/reference/checks/redis/) | yes | yes | yes | A Unix socket on Linux and macOS only |
| [`nginx`](/pulsix/reference/checks/nginx/) | yes | yes | yes | — |
| [`apache`](/pulsix/reference/checks/apache/) | yes | yes | yes | — |
| [`caddy`](/pulsix/reference/checks/caddy/) | yes | yes | yes | — |
| [`phpfpm`](/pulsix/reference/checks/phpfpm/) | yes | yes | yes | A `unix:` socket can only be read on the host that has it |
| [`script`](/pulsix/reference/checks/script/) | yes | yes | yes | Which programs may run and their environment; see [Which programs are allowed](/pulsix/reference/checks/script/#which-programs-are-allowed) |

On every system the agent runs as a system service — root on Linux and macOS, SYSTEM on
Windows — which is what lets it read disks, sensors and the container engine without
further setup.

## A starting set for every system

The six checks every organization starts with (`cpu`, `memory`, `disk`, `service`,
`network`, `uptime`) work on all three systems without change; they discover what each
system has. A rule on a reading a system does not report, such as `cpu.load5` on
Windows, simply has nothing to judge there.

The `service` check is the exception: its starting unit `sshd` only matches the OpenSSH
server on Windows. Linux needs the unit's full name (`sshd.service`, or `ssh.service` on
Debian and Ubuntu) and macOS the label `com.openssh.sshd`. Edit the check's units, or give
each system a `service` check of its own under the same key in a monitoring group; see [The check every organization starts
with](/pulsix/reference/checks/service/#the-check-every-organization-starts-with).
