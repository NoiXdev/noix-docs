---
title: Maintenance windows
description: Plan maintenance on a host, an inventory group or the whole organization, once or on a recurring timetable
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
| **The whole organization** | every host |

Deleting a host or a group deletes its maintenance windows.

## When

- **Once**: from a start to an end time (at most a year apart), entered in your
  browser's time zone.
- **Recurring**: a cron expression for when each occurrence starts, how long it
  lasts (`90m`, `2h`, up to 31 days, whole minutes) and the time zone the expression
  is read in — for example `0 2 * * 6`, `4h`, `Europe/Berlin` for every Saturday from
  02:00 to 06:00 local time. Changes between summer and winter time are handled the
  same way as for schedules.

A note on the window is shown in the list, for example the ticket it belongs to.

## Who may do what

Everyone in the organization sees maintenance windows; **operators** (and above)
create, edit and delete them.

:::note[Coming later]
Silencing alerts during a window and announcing windows on status pages arrive with
alerting and status pages.
:::
