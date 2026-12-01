---
title: Proxmox VE check
description: The Proxmox VE check reports a node's own state, its guests and storages, and the cluster's quorum, high availability, Ceph and replication.
sidebar:
  label: Proxmox VE
  order: 31
---

The Proxmox VE check reports a Proxmox VE node, the guests (VMs and containers) on it,
the storages it sees and the state of its cluster: quorum, high availability, Ceph and
replication. Its plugin is `proxmox`, and it runs on the agent of each node, which reads
the node it runs on. It is **not** set up for new organizations; a node's host page
offers to turn it on. In the check form's plugin picker it is called *Proxmox VE*.

This page is the reference. How to turn it on, the **Clusters** page, guests with their
own agent and where alerts belong are explained in the [Proxmox VE user
guide](/pulsix/user/proxmox/).

## When to use it

- To be told when a cluster loses quorum, a node goes offline, a storage stops or fills
  up, a guest that should run does not, a backup is too old, or Ceph, high availability
  or replication report a problem. The [default rules](#default-rules) cover all of these.
- To see every cluster with its nodes, guests and storages on the **Clusters** page.

The check only reads. It never starts, stops or moves a guest, and it never mounts or
activates a storage. To watch what happens inside a guest, install the agent in the
guest as well.

## Platforms

| System | What it does |
|---|---|
| Linux, on a Proxmox VE node | Reports everything on this page |
| Linux, not a Proxmox VE node | Reports nothing but *collection failed* with "not a Proxmox VE node" |
| macOS, Windows | Not supported: the check reports "not a Proxmox VE node" |

- Install the agent on **every** node. Each node reports itself, its own guests and the
  storages it sees, so a node without an agent is missing from the picture.
- Nothing is set up in Proxmox VE: no user, no token. The agent, which runs as root,
  reads the node's own files and asks the node's own API with Proxmox VE's command-line
  tool `/usr/bin/pvesh`.
- A host counts as a Proxmox VE node when `/etc/pve/local` and `/usr/bin/pvesh` exist.
- Before every call, `/usr/bin/pvesh` and every folder on its way must belong to root and
  be writable by nobody else, the same rule as for [script
  programs](/pulsix/reference/checks/script/#which-programs-are-allowed). A standard
  installation passes.
- Ceph health is read only on a node where Ceph is set up for the cluster **and**
  installed (`/etc/pve/ceph.conf` and `/etc/ceph/ceph.conf` both exist).

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `guests` | Guests | list (one entry per line) | empty: every guest on the node | At most 256 entries, each at most 128 bytes without control characters: a VM or container ID such as `101`, or a guest name |
| `expected_running` | Must run | list (one entry per line) | empty | At most 256 entries, each at most 128 bytes without control characters: IDs or names |

An entry that is a whole number is read as a guest ID; anything else is a guest name.

#### guests

Limits the guest readings to these guests. Empty means every guest on the node. The
node, cluster, member, storage and replication readings are reported either way; a
replication job is reported only for a guest the check reports. Templates are never
reported.

#### expected_running

A guest **should run** (`pve.should_run` is 1) when any of these holds:

- its configuration has *Start at boot* (`onboot: 1`);
- high availability manages it with the requested state *started* (the default for an
  HA resource);
- it is listed in **Must run**.

The [default rule](#default-rules) *Proxmox guest not running* alerts when such a guest
is not running. List a guest here that must run but neither starts on boot nor is under
high availability.

### In the web interface

The quickest way: open the node's host page. When the agent has found Proxmox VE, the
page shows **Proxmox VE detected** with a **Turn on** button, which adds a check with
key `proxmox`, an interval of 60 seconds, bound to that host.

To cover every node at once, add the check under **Checks → New check**, bound to a
[monitoring group](/pulsix/user/monitoring/#monitoring-groups) of your nodes:

- **Plugin:** *Proxmox VE*
- **Key:** `proxmox`
- **Interval (seconds):** `60`
- **Guests:** empty
- **Must run:** `203`

Bind it to nodes only: on any other host it reports *collection failed*.

### In agent.yaml

```yaml
checks:
  local-proxmox:
    plugin: proxmox
    interval_seconds: 60
    params:
      expected_running: ["203", web01]
```

Quote a guest ID: unquoted, YAML reads `203` as a number, and the list takes text. The
rules for checks on the host are in [Agent
configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

Every reading starts with `pve.`. The items are:

| Item | What it is |
|---|---|
| `node` | The node itself |
| `cluster` | The cluster as this node sees it. A node outside a cluster reports it too, as a cluster of one |
| `member/<node>` | Each node of the cluster, by its name; a standalone node is its own one member |
| `storage/<id>` | Each storage this node sees, by its storage ID, for example `storage/local-lvm` |
| `qemu/<vmid>` | Each VM on this node, for example `qemu/101` |
| `lxc/<vmid>` | Each container on this node, for example `lxc/203` |
| `replication/<job>` | Each replication job of a guest on this node, by its job ID, for example `replication/101-0` |

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `pve.version` | `node` | word, for example `8.2.4` | The node's Proxmox VE version |
| `pve.cpu_pct` | `node` | % | Processor use of the node as Proxmox VE reports it, all cores together |
| `pve.memory_pct` | `node` | % | Memory in use against the node's memory |
| `pve.load1` | `node` | number | Load average over the last minute |
| `pve.subscription` | `node` | word, for example `active`, or `notfound` without a subscription | The node's subscription status as Proxmox VE reports it |
| `pve.updates_pending` | `node` | count | Package updates waiting to be installed |
| `pve.quorate` | `cluster` | 1 or 0 | 1 when the cluster has quorum. Only in a cluster |
| `pve.nodes` | `cluster` | count | Nodes in the cluster; 1 on a standalone node |
| `pve.nodes_online` | `cluster` | count | Nodes online |
| `pve.ha_resources` | `cluster` | count | Guests that high availability manages; 0 without high availability |
| `pve.ha_errors` | `cluster` | count | Of those, the ones in the state `error` |
| `pve.ceph_health` | `cluster` | word: `HEALTH_OK`, `HEALTH_WARN` or `HEALTH_ERR` | Ceph's overall health. Only where Ceph is set up and installed on this node |
| `pve.online` | `member/<node>` | 1 or 0 | 1 when that node is online in the cluster |
| `pve.active` | `storage/<id>` | 1 or 0 | 1 when the storage is available on this node |
| `pve.used_pct` | `storage/<id>` | % | Space used against the storage's size. Only while active and its size is known |
| `pve.used_bytes` | `storage/<id>` | bytes | Space used. Only while active |
| `pve.total_bytes` | `storage/<id>` | bytes | The storage's size. Only while active |
| `pve.status` | `qemu/<vmid>`, `lxc/<vmid>` | word, for example `running` or `stopped` | The guest's state as Proxmox VE reports it |
| `pve.should_run` | `qemu/<vmid>`, `lxc/<vmid>` | 1 or 0 | 1 when the guest should run (see [expected_running](#expected_running)) |
| `pve.cpu_pct` | `qemu/<vmid>`, `lxc/<vmid>` | % | Processor use against the guest's own cores: 100 means all of them busy |
| `pve.memory_bytes` | `qemu/<vmid>`, `lxc/<vmid>` | bytes | Memory in use |
| `pve.memory_pct` | `qemu/<vmid>`, `lxc/<vmid>` | % | Memory in use against the guest's memory limit |
| `pve.uptime_seconds` | `qemu/<vmid>`, `lxc/<vmid>` | seconds | Time since the guest started |
| `pve.backup_age_seconds` | `qemu/<vmid>`, `lxc/<vmid>` | seconds | Time since the guest's last successful backup. Only once a backup is known |
| `pve.ha_state` | `qemu/<vmid>`, `lxc/<vmid>` | word, for example `started`, `stopped` or `error` | The guest's high-availability state as Proxmox VE reports it. Only for guests under high availability |
| `pve.replication_fail_count` | `replication/<job>` | count | The job's failure count as Proxmox VE keeps it; 0 when its last run succeeded |
| `pve.replication_last_sync_age_seconds` | `replication/<job>` | seconds | Time since the job's last successful sync. Only once it has synced |

- `pve.cpu_pct` and `pve.memory_pct` mean the node on item `node` and the guest on a
  guest item.
- The words (`pve.version`, `pve.subscription`, `pve.ceph_health`, `pve.status`,
  `pve.ha_state`) have no graph. Every other reading is a number.
- Every node of a cluster reports the `cluster` and `member/<node>` items. Pulsix
  merges what concerns the cluster into one alert per cluster; see [Where an alert
  belongs](/pulsix/user/proxmox/#where-an-alert-belongs).
- A guest, storage, cluster member or replication job that a node no longer lists — a
  guest moved to another node or deleted, a storage removed — is forgotten on that
  node's host at once instead of turning *stale*. A moved guest is reported by its new
  node from then on.

### What is refreshed less often

Each round asks the node's API once and reads the rest from the cluster's files, so the
check stays light. These are refreshed only about every **15 minutes**:

- `pve.version`, `pve.subscription`, `pve.updates_pending` and `pve.ceph_health`;
- the backups behind `pve.backup_age_seconds`;
- each guest's configuration (*Start at boot* for `pve.should_run`), read at once for a
  guest the check has not seen before.

All but the guest configurations are refreshed in the background, so a slow backup
server never delays a round. After the agent or the check starts, those readings are
missing until the first refresh has finished: usually by the next round, at most about
three minutes later.

### Where the last backup comes from

The newest successful backup of a guest counts, from two places:

- the backup listings of the node's backup storages that need no mount: a Proxmox
  Backup Server, or a directory storage that is neither shared nor a mount point;
- the node's own backup task history, which also covers backups to NFS or CIFS
  storages that the check does not list. The first read looks back 31 days, every later
  one 3 days, so a backup job that runs longer than three days is missed.

Only this node's tasks are read: a guest migrated here keeps the backups taken on its
old node only through the storage listings. A guest that was never backed up reports no
`pve.backup_age_seconds` and raises no backup alert.

When several clusters share one backup datastore, use a separate namespace for each
cluster: backups are matched by guest ID.

## Default rules

Every organization has these rules. They match nothing in an organization without a
`proxmox` check.

| Rule | Condition | Severity |
|---|---|---|
| Proxmox cluster not quorate | `pve.quorate < 1` | crit |
| Proxmox node offline | `pve.online < 1` | crit |
| Proxmox storage not active | `pve.active < 1` | crit |
| Proxmox storage usage warning | `pve.used_pct >= 85`, clears below 80 | warn |
| Proxmox storage usage critical | `pve.used_pct >= 95`, clears below 90 | crit |
| Proxmox guest not running | `pve.status != "running" and pve.should_run == 1` (an expression rule) | crit |
| Proxmox backup too old | `pve.backup_age_seconds > 172800` (two days) | warn |
| Proxmox HA error | `pve.ha_errors > 0` | crit |
| Ceph health warning | `pve.ceph_health` is `HEALTH_WARN` | warn |
| Ceph health error | `pve.ceph_health` is `HEALTH_ERR` | crit |
| Proxmox replication failed | `pve.replication_fail_count > 0` | crit |

There is no rule on `pve.updates_pending` or `pve.version`. You can edit, turn off or
delete each rule; see [Starter rules](/pulsix/user/rules-and-states/#starter-rules) and
[Default alerts](/pulsix/user/proxmox/#default-alerts).

## Errors

A reading that cannot be taken shows *collection failed* with the reason. Most reasons
quote what Proxmox VE answered.

- "not a Proxmox VE node", on `pve.version` of item `node`: the check runs on a host
  that is not a Proxmox VE node. Bind it to your nodes only.
- "read /etc/pve/.members: …", on `pve.version`: the cluster's file system is not
  available, so nothing else is reported. Check that the node's cluster service runs.
- "pvesh get /cluster/resources: …", on `pve.nodes` of item `cluster`: the node's API
  did not answer. The node's load and the background readings still report; guests,
  storages and the rest of the cluster readings do not.
- "pvesh at /usr/bin/pvesh is not safe to run as root (…)": `/usr/bin/pvesh` or a folder
  on its way can be changed by an account other than root. Restore the standard owner
  and permissions.
- "pvesh get <path>: context deadline exceeded": one call took longer than 20 seconds.
  "pvesh get <path>: pvesh output exceeds 4 MiB": an answer was too large.
- "read /etc/pve/ha/resources.cfg: …", on `pve.ha_resources` and `pve.ha_errors`.
- "read /etc/pve/pve-root-ca.pem: …" or "the cluster root CA is not a PEM certificate",
  on `pve.nodes`: Pulsix identifies a cluster by its root certificate. The readings
  still arrive, but this node's part of the **Clusters** page is not updated.
- A failed background refresh shows on its own reading: `pve.version`,
  `pve.subscription`, `pve.updates_pending` or `pve.ceph_health`.

Some problems are written to the agent's log instead of a reading: a failed backup
listing (the storage's previous listing is kept), a replication file that cannot be
read, and a node with more than 2000 guests, 256 storages, 128 cluster members or 256
replication jobs, of which only the first are reported.

An agent from before this check existed does not run it; see [Older
agents](/pulsix/reference/checks/how-checks-work/#older-agents).

## Examples

**Watch every node.** Put your nodes in a monitoring group and bind one `proxmox` check
to it, **Guests** and **Must run** empty. The default rules then cover quorum, nodes,
storages, guests that start on boot, backups, high availability, Ceph and replication.

**A guest that must run but does not start on boot.** Add its ID to **Must run**, for
example `203`. *Proxmox guest not running* then alerts when it stops.

**Pending updates.** Add a form rule `pve.updates_pending > 0` for 7 days with
severity *warn* to be reminded of a node left unpatched.

## Related pages

- [Proxmox VE user guide](/pulsix/user/proxmox/)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Items and decisions](/pulsix/user/items/)
- [Docker check](/pulsix/reference/checks/docker/)
