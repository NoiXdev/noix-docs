---
title: Alerting
description: Alerts open automatically on a sustained warning or critical, and can be acknowledged, snoozed and silenced, each with its own timeline.
sidebar:
  order: 6
---

An **alert** is the durable record of one episode — a check, or a whole host, that
stayed in *warn* or *crit* long enough to matter, from the moment it started to the
moment it was fixed. Where a reading's [state](/pulsix/user/rules-and-states/) is only
ever "right now", an alert is something you can look back on later and ask when it
started, how bad it got, and who knew about it.

:::note[Who gets told]
Opening, closing or changing an alert can reach a notification channel — an e-mail
list, or a webhook to a chat tool or any other HTTP endpoint — but only if an **alert
route** says so. Nothing is sent by default; see [Notifications → Alert
routes](/pulsix/user/notifications/#alert-routes) for what a route decides, how
several of them combine, how a route can be limited to certain hours, how a route can
hand delivery off to an on-call rotation instead of a fixed list of channels, and how
a route can [escalate to further channels](/pulsix/user/notifications/#escalation-chains)
when nobody acknowledges it in time.
:::

## One episode, one alert

A check that goes *ok → warn → crit → warn → ok* produces exactly **one** alert, not
three. Rising or falling severity while the alert is open updates that same row
instead of opening a new one. Three facts about it are shown separately, because they
answer three different questions:

| | Answers |
|---|---|
| **Open / Closed** | Is this still going on? |
| **Peak severity** | How bad did it get, at the worst moment? |
| **Current severity** | How does it read right now? |

Peak severity only ever rises for the life of an alert: a critical alert that calms
down to a warning is still shown as one that peaked at critical, because that is the
fact worth triaging on. If a check keeps flipping between *ok* and a worse state,
Pulsix marks it **flapping** while that is still happening and **flapped** once the
alert has closed — and while it is flapping, the alert's current severity holds at the
last non-*ok* value rather than chasing the check down to *ok* on every dip. That is
also why an alert can show **Open** with a severity next to it even though the check
happens to read *ok* at the exact moment you look.

## The reason on an alert

An alert on a check from the Pulsix server can say why. For a down check (`….up`) it is
the check's [failure reason](/pulsix/reference/checks/server-checks/#failure-reasons) at the time,
such as `timeout` or `refused`. For a failed [web assertion](/pulsix/reference/checks/assertions/)
it is the statement and what was seen, for example `status == 200 — saw 503`. Other
alerts have no reason.

The reason is taken when the alert opens and when its severity changes, and kept as of
that moment; it is not updated while the severity stays the same. A down check's alert
that opened with `timeout` keeps saying `timeout` even if the check later fails with
`refused`, and an alert that opened before the check reported any reason has none until
its severity changes.
It shows under the alert in the alert list, on the host's Alerts card and per event in the
timeline, and it is part of notifications. An escalation carries the latest reason.

## Where to find alerts

**Alerts** in the sidebar lists every alert in the organization, newest first, as a
table with the columns *Alert*, *Open*, *Peak*, *Tracked*, *Acknowledged* and *Mute*;
the arrow on *Open* says so. Click a column heading (all but *Mute*) to sort by it, and
again to turn the direction; the columns menu chooses which
show, and the footer pages through the list, for example *1–25 of 137 alerts*; while a
filter is on, the filter bar also counts the alerts that match (*12 alerts*). **State**
and **Severity** sit in the filter bar; **+ Filter** adds
**Scope**, **Acknowledged** or **Muted**. Every filter in use shows as a pill with a cross
that removes it, and **Reset** clears them all. The filters are:

| Filter | Narrows to |
|---|---|
| **State** | Open or closed alerts |
| **Severity** | The alert's current severity — *warn*, *crit*, or *unknown* (which only ever appears on a host-wide alert, see [below](#when-a-host-goes-silent)). A host-wide alert with severity *warn* is the [warning for a client that stays away](#when-a-client-stays-away) |
| **Scope** | One specific check reading (the filter calls this *Tuple*) versus a whole host that has gone silent (*Host*) |
| **Acknowledged** | Whether a human has acknowledged it |
| **Muted** | Whether it is currently snoozed, silenced, or inside a maintenance window |

An alert about a [Proxmox VE cluster](/pulsix/user/proxmox/#default-alerts)
names the cluster instead of a host, and the cluster's page lists its alerts.

While alerts in the organization are open and nobody has acknowledged or muted them,
the browser tab's icon shows a **red dot**, for everyone who can see alerts — so a
background tab tells you something needs attention. Acknowledging, snoozing or muting
the alerts clears it. Only the organization open in that tab counts.

A host's own page has an **Alerts** tab listing its currently open alerts; *Full
history, including closed alerts* opens the full history for that host on the Alerts
page, where a pill names the host (*Host: …*) until you remove it, and *Who is
notified?* unfolds the alert routes that cover the host.

On a phone every alert is a card: the alert and its host at the top with its tracked
severity at the top end, the other columns as lines below. The filters fold behind a
**Filter** button, and a sort control replaces the column headings.

## Acknowledging

**Acknowledge**, with an optional note of up to 1000 characters (*Acknowledge alert*
dialog), says a human has seen this — nothing more. It
does not stop anything, and nothing is suppressed because of it; see
[Muting](#muting-snooze-and-silence) for what does.

An acknowledgement covers the severity it was given at, and anything calmer. If the
alert then gets *worse*, the acknowledgement no longer covers it: the alert counts as
unacknowledged again, and its timeline records the moment that happened. That is
deliberate — nodding off a warning must not quietly wave through the critical that
follows it. Getting *better* never does that: an alert acknowledged at critical that
eases back to warning stays acknowledged. But once a worse severity has voided an
acknowledgement, it stays voided — even if the alert later calms back down to, or
below, the severity it was acknowledged at, it still needs to be acknowledged again.
The alert got worse since a human last looked at it, so asking that human to look
again is the point, not an inconvenience — and it is also what lets [an escalation
chain](/pulsix/user/notifications/#escalation-chains) keep climbing instead of
reading the old nod as still covering what came after it.

**Unacknowledge** reverses it by hand, if it was given by mistake.

On the Alerts page these actions are in the row's **…** menu (right-click the row opens
the same menu): *Acknowledge* or *Unacknowledge*, *Snooze* or *Unsnooze*, *Show
timeline* or *Hide timeline*. On a host's *Alerts* tab they are buttons on each alert. If an action is
refused, the reason shows in its dialog.

## Muting: snooze and silence

Two different ways to stop an alert bothering you, shown the same way on the list —
**Muted**, with the reason and until when:

- **Snooze** applies to one open alert. The *Snooze alert* dialog offers *1 hour*, *4
  hours*, *24 hours*, *Until a time* (with a date and time to pick) and *Until the alert's
  severity next changes*, a snooze that lifts itself the moment anything does. *Snooze*
  stays off until you choose. **Unsnooze** lifts it early.
- **Silence** is wider: it mutes every alert matching a host, an [inventory
  group](/pulsix/user/inventory-and-variables/), a [monitoring
  group](/pulsix/user/monitoring/#monitoring-groups) — for example every database
  server at once — or the whole organization, for as long
  as a window is active. A silence *is* a [maintenance
  window](/pulsix/user/maintenance-windows/) — create one and set its reason to
  *Silence* instead of *Maintenance* — so it has a start and end, or a recurring
  schedule, like any other window, and is managed by the same people. The two reasons
  are independent: a maintenance window does not silence alerts, and a silence does
  not pause scheduled runs.

The alerts of a [host from Terraform](/pulsix/user/terraform/hosts/#while-an-apply-runs)
can also be muted for the reason **Terraform apply**: while an apply of its workspace runs whose plan deletes or
replaces something, its alerts show "Muted — Terraform apply, until … at the latest". It
mutes like a maintenance window and ends when the apply ends. Nobody sets it; it is not a
maintenance window and does not appear under Maintenance windows.

A silence on a monitoring group follows the group: it covers the hosts in it at the
moment an alert comes up, so a host tagged or added into the group later is silenced
too.

If more than one of a snooze, a silence and a maintenance window covers the same
alert at once, Pulsix shows whichever one lasts the longest — the fact that matters is
when you will hear about it again, not which mechanism got there first.

:::note[Muting is not the same as a delivery window]
An alert route can also be limited to certain hours (see [Notifications → Alert
routes](/pulsix/user/notifications/#delivery-windows)); outside those hours the alert
still shows here exactly as usual, open and unmuted, only the *notification* waits. A
silence or a maintenance window is different: it always wins, even over a severity a
route is set to deliver at any hour.
:::

## When an alert closes

An open alert closes one of four ways, and the timeline says which:

- **Resolved** — the check is back to *ok* and, for one that was flapping, has settled
  down. Deleting the rule that was judging a check also closes its alert resolved:
  with no rule left, the check reads *ok*.
- **Stale** — the thing the alert was about stopped existing while the alert was still
  open: the check was removed or disabled, or the item it watched was [ignored by
  decision](/pulsix/user/items/#ignoring-an-item). Pulsix does not call that resolved
  — nobody fixed anything, the question just stopped being asked. If the same check
  alerts again within an hour (you switched it off and on again, took the host out
  of monitoring for a moment, or removed an ignore decision), the new alert keeps the acknowledgement and the snooze
  of the one that closed stale, and its timeline says so; an acknowledgement is not
  kept when the new alert is worse than what was acknowledged. The new alert still
  notifies once, unless the kept snooze mutes it.

  A check that comes back after it was not measured for a while starts afresh: the new
  alert opens at the first new reading, and a rule that waits for a condition to last
  a number of minutes counts those minutes again from there. A sleeping disk or an
  exported pool is different: its readings only wait, and their alerts stay open.
- **Forgotten** — the item the alert was about was [forgotten](/pulsix/user/items/#forgetting-an-item),
  by hand or because it delivered nothing for seven days by default. Like *stale*,
  this is not a resolution; notifications handle it as a resolve.
- **Removed from Terraform** — the host is a [host from
  Terraform](/pulsix/user/terraform/hosts/) and the workspace's state no longer lists it.
  Its alerts close with this reason, the timeline says "Closed — removed from Terraform
  (the state no longer lists the host)", and no alert opens for the host again unless the
  state lists it again or the host is detached from Terraform.

Deleting a host is different: its alerts, open and closed, are deleted with it.

## When a host goes silent

If a host stops reporting altogether, Pulsix opens **one** alert for the host, not one
for every check that was running on it — a dead agent should not read as forty
separate alerts. This host-wide alert names no check, item or metric of its own, and
its timeline shows only what people did to it (acknowledge, snooze, close): there is
no per-check history behind a host-wide alert the way there is for a single check.

One gap this leaves on purpose: a single check reading *unknown* while the rest of the
host is fine raises no alert of its own — only the host-wide roll-up does. It still
shows as *unknown* on the host's own page and in the fleet overview; it simply does
not open an alert by itself.

### When a client stays away

A host marked as a [client](/pulsix/user/hosts/#servers-and-clients) does not open
this alert when it is switched off. Alerts that were open stay, an escalation already
running on one continues, and a host-wide alert from while the client was on stays
open through the shutdown. If it has not been seen
for longer than the limit in the organization's settings (14 days by default), one
host-wide alert with severity *warn* opens, reading "not seen since" and the time of
its last contact, and notifies like any warning. It replaces an open unknown host-wide alert of that client (which closes as *stale*).
It closes as resolved when the client is back. See [When a client is
off](/pulsix/user/monitoring/#when-a-client-is-off).

## The timeline

On the Alerts page, a press on an alert's row (or *Show timeline* in its row menu, or the
arrow at the start of the row) unfolds its timeline in a panel right under the row, and
the list stays in view; a second press, *Hide timeline* or **Escape** folds it again.
The timeline lists every severity change the check went through,
each with the reason it had at that moment, interleaved with everything a person did to the alert — acknowledged, overtaken by a
worse severity, snoozed, unsnoozed, closed — in the order it actually happened. It is
the answer to "what happened, and when did someone notice", for one episode start to
finish.

On a host's *Alerts* tab, *Show timeline* unfolds the timeline right below the alert,
grouped by day, and *Hide timeline* folds it again.

## Who can see and change this

| Role | Alerts |
|---|---|
| Viewer | Sees every alert, its timeline, and whether and why it is muted |
| Operator and above | Also acknowledges, unacknowledges, snoozes and unsnoozes |

Silencing is a maintenance window, so the same rule applies there: operators and above
create, edit and delete them — see [Maintenance windows → Who may do
what](/pulsix/user/maintenance-windows/#who-may-do-what).

## What is not here yet

- **Bulk acknowledge.** Each alert is acknowledged on its own.
- **Creating an incident from an alert**, and announcing a silence on a status page —
  both arrive with [status pages](/pulsix/user/status-pages/).
