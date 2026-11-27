---
title: Proxmox VE
description: Watch Proxmox VE nodes, their guests and storages, and see each cluster on one page
sidebar:
  order: 5.7
---

Pulsix can watch Proxmox VE nodes beyond the usual host checks. It shows:

- each node's state;
- every guest (VM or container) with the node it runs on;
- the storages as each node sees them;
- the cluster's own state: quorum, high availability, Ceph and replication.

Nodes of the same cluster are grouped automatically. A node that is not part
of a cluster shows as a cluster of its own.

## Turning it on

1. Install the Pulsix agent on **every** node. Each node reports itself, its
   own guests and the storages it sees, so a node without an agent is missing
   from the picture.
2. Open the node's host page. When the agent has found Proxmox VE there, the
   page shows **Proxmox VE detected** with a **Turn on** button. The button
   adds a *Proxmox VE* check for that host.

You can also add a check of type *Proxmox VE* yourself on the **Checks** page,
for a host, a group or the whole organization.

You set up nothing in Proxmox VE itself: no user, no token. The agent reads
the node it runs on.

### Options

| Option | Meaning |
|---|---|
| **Guests** | Limits the check to these guests, one per line, by ID (`101`) or name. Empty means every guest on the node. |
| **Must run** | Guests that must be running, in addition to the ones Pulsix already treats as "should run" (see below). |

## What it reports

- **Node:** Proxmox VE version, CPU, memory and load as Proxmox VE sees them,
  subscription state, and the number of pending updates. The version and the
  pending updates are refreshed about every 15 minutes.
- **Guests:**
  - state (running, stopped, paused) and uptime;
  - CPU against the guest's cores and memory against its limit;
  - high availability state;
  - age of the last backup.
- **Storages:** per node, whether the storage is active, and how much of it
  is used.
- **Cluster:**
  - quorum and the members online;
  - high availability resources and the ones in error;
  - Ceph health, where Ceph is set up;
  - replication jobs with their last sync and failures.

These values are ordinary check values. You can use them in
[rules](/pulsix/user/rules-and-states/) and see them as graphs, like any
other check.

### Guests that should run

A guest **should run** when any of these holds:

- it starts on boot;
- high availability keeps it started;
- it is listed under **Must run**.

The guest list marks such a guest. A guest that moves to another node is never
treated as "not running" while it moves.

### Last backup

Pulsix finds a guest's last successful backup in two places, and the newer
one counts:

- the backup entries on the node's backup storages;
- the node's own backup task history.

A guest that was never backed up shows **No backup**.

When several clusters share one backup datastore, use a separate namespace
for each cluster. Backups are matched by guest ID, so another cluster's
guest `100` could otherwise make yours look backed up.

## The Clusters page

**Clusters** in the sidebar lists every cluster and standalone node with its
nodes, guests and quorum. A cluster's page shows:

- **Nodes:** each with its state, version and pending updates, and a link to
  its host page.
- **Guests:** ID, name, type, state, the node it is on now, CPU and memory,
  last backup, and the guest's own Pulsix host if it has one.
- **Storages:** per node, active or not, and used against total. A shared
  storage is marked as such.
- **Proxmox VE:** quorum, high availability, Ceph, replication and
  subscription. Where the cluster state came from one node, the page names
  that node.

Everyone who may see the organization's hosts may see its clusters.

On a node's host page, a **Proxmox VE** section links to the cluster and lists
the guests on that node.

## Guests with their own agent

The node sees a guest from the outside. To watch what happens inside a VM or
container (its services, disks or processes), install the Pulsix agent in it
as well. Pulsix then links the two automatically:

- the guest row on the cluster page links to the guest's own host page;
- the guest's host page says **Runs on node … in cluster …**, and follows the
  guest when it moves to another node.

A VM is matched by its machine UUID. A container has none and is matched by
its network addresses. Pulsix links only within the same organization, and
only when the match is clear:

- When several hosts match one guest, for example clones of one template,
  the guest shows **Ambiguous** and is linked to none of them.
- When several guests match one host, for example a restored copy next to
  the original VM, the existing link stays as long as that guest still
  matches. Otherwise the one running guest is linked. If none or several of
  them run, nothing is linked and the host shows that it is ambiguous.

## When a guest moves

A guest is identified by its cluster and its ID. When it moves to another
node, it shows on the new node and leaves the old one. Moving raises no
alert. Its graphs stay with the node that measured them.

## Default alerts

Every organization gets these rules ready-made. You can change or turn off
each of them on the **Rules** page, like any other rule.

| Alert | Severity |
|---|---|
| Cluster not quorate | critical |
| A node of the cluster offline | critical |
| Storage not active | critical |
| Storage at least 85 % full (ends below 80 %) | warning |
| Storage at least 95 % full (ends below 90 %) | critical |
| Guest should run and does not | critical |
| Last backup older than 2 days | warning |
| High availability resource in an error state | critical |
| Ceph health warning | warning |
| Ceph health error | critical |
| Replication job failed | critical |

- **Pending updates** are shown on the node and raise no alert. Add your own
  rule if you want one.
- **A guest that was never backed up** raises no backup alert. Guests left
  out of backups are usually left out on purpose.
- **High availability** counts only resources that are in the error state.
- Alerts start with the node's first full report, about a minute after the
  check is turned on. A problem that already exists alerts right away.

### Where an alert belongs

- **On the offline node's own host:** "node offline". That node's own
  maintenance window mutes it during a planned reboot.
- **On the node:** a storage that is not active there, and how full a
  storage is that only this node uses.
- **On the cluster, once:** quorum, high availability, Ceph, replication, how
  full a shared storage is, and the guests' alerts. A full shared storage
  alerts once, not once per node.

When the nodes disagree, for example while the cluster is split, the alert
fires when any node reports the problem. The alert's timeline shows which
node reported what.

A guest's alert stays open while the guest moves to another node. It ends
about ten minutes after no node reports the guest any more.

## A cluster without nodes

When the last node of a cluster stops reporting, or its check is turned off,
the cluster stays on the **Clusters** page as **No nodes reporting** if it has
alerts, an alert route or a maintenance window. Its open alerts end then, and
its alert history stays. When its nodes report again, it comes back with its
routes and windows.

This also happens when a standalone node joins a cluster or a cluster is
renamed: the old entry stays with its history next to the new one. Routes and
maintenance windows for the old entry do not move along, so point them at the
new one. A cluster with nothing attached disappears.

You can delete a cluster with no nodes reporting from its page. Its alert
history, its routes and its maintenance windows are deleted with it.

## Limits

- A backup job that runs longer than three days is not found in the task
  history.
