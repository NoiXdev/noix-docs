---
title: Maintenance windows
description: Plan maintenance on a host, a group, a cluster or the whole organization, once or on a recurring timetable
sidebar:
  order: 4.8
---

A *maintenance window* marks a stretch of time in which hosts are being worked on.
Schedules can react to it: skip their run, or leave the hosts in maintenance out
(see [Schedules → Maintenance windows](/pulsix/user/schedules/#maintenance-windows)). The
calendar on the *Schedules* page draws every window as a violet bar.

Windows are listed under *Maintenance* in the sidebar, with whether each one is
active right now.

## What a window covers

| Applies to | Covers |
|---|---|
| **One host** | that host |
| **An inventory group** | every managed host in the group and in its subgroups — the same hosts a job template scoped to that group would run on |
| **A monitoring group** | every host the group's [selector](/pulsix/user/monitoring/#monitoring-groups) matches at the moment an alert comes up — not a fixed list: a host tagged into the group later is covered, a host tagged out is not |
| **A cluster** | a [Proxmox VE cluster](/pulsix/user/proxmox/): the cluster's own alerts and the alerts of all its nodes |
| **The whole organization** | every host |

A guest's alert is also muted by a window on the node the guest runs on at
that moment. On a standalone node, a window on the node's host also mutes its
guests' alerts. A cluster or monitoring-group window does not hold back
scheduled runs, even with the reason *Maintenance*; use a host or inventory-group
window for that.

Deleting a host or a group deletes its maintenance windows.

## Why: maintenance or silence

Every window has a reason, shown as a label in the list:

| Reason | Means |
|---|---|
| **Maintenance** | Work is happening. Scheduled runs can skip the hosts in the window (see [Schedules → Maintenance windows](/pulsix/user/schedules/#maintenance-windows)); alerts are not affected. |
| **Silence** | Do not raise alerts for the hosts in the window — see [Alerting → Muting](/pulsix/user/alerting/#muting-snooze-and-silence). Scheduled runs are not affected. |

The two are independent: a maintenance window does not silence alerts, and a silence
does not pause scheduled runs. If you need both at once, create two windows.

## When

- **Once**: from a start to an end time (at most a year apart), entered in your
  browser's time zone.
- **Recurring**: a cron expression for when each occurrence starts, how long it
  lasts (`90m`, `2h`, up to 31 days, whole minutes) and the time zone the expression
  is read in — for example `0 2 * * 6`, `4h`, `Europe/Berlin` for every Saturday from
  02:00 to 06:00 local time. Changes between summer and winter time are handled the
  same way as for schedules.

A note on the window is shown in the list, for example the ticket it belongs to.

## Follow-up runs

A [follow-up run](/pulsix/user/playbooks-and-jobs/#follow-up-runs) of a scheduled run
checks windows too, at the moment it is due and for the hosts it would run on, using
the schedule's own setting; if that schedule has since been deleted, the follow-up runs
anyway. A run started by hand or by a webhook, and everything
chained to it, ignores windows.

## Who may do what

Everyone in the organization sees maintenance windows; **operators** (and above)
create, edit and delete them.

:::note[Coming later]
Announcing a window on a status page arrives with [status
pages](/pulsix/user/status-pages/).
:::
