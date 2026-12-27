---
title: Items and decisions
description: Items Pulsix discovers on a host — mounts, service units and anything else a check reports — and deciding that one of them should not be judged.
sidebar:
  order: 5.6
---

A check reports against things with names: a mount like `/var`, a service unit like
`sshd`. Pulsix keeps each of those as an **item** in its own right, not just a label
on a reading — when it was first seen, on which host, by which check, and whether an
operator has decided it should be judged or left alone.

:::note[What this does not do]
A decision changes whether an item has a state. It never stops measuring the item —
readings and graphs keep arriving either way — and nothing here sends a notification;
see [Alerting](/pulsix/user/alerting/) for what happens once a state opens an alert.
:::

## Discovery

Pulsix records every item a check reports the first time it sees it, together with
the date. On a host's page, the **Checks** section shows a row for every item a check
reports — every mount the `disk` check found, every unit the `service` check watches.
The same list across the whole organization, with when each item was first and last
seen, is available through the [API](/pulsix/reference/api/) (`GET
/api/v1/orgs/{org}/items`, filtered by `check` and by an `item` pattern). It answers
questions a single host can't, such as "which hosts have a `/backup` mount". The app
does not show this organization-wide list yet; the **Items** tab under *Checks* lists
the decisions.

An item that stops being reported — a mount that was unmounted, a unit that was
removed — stays listed, with the date it was last seen, because nothing announces that
it is gone: the readings for it simply stop arriving. It is marked *stale* until it is
[forgotten](#forgetting-an-item).

A host can have at most 4096 distinct readings — a check, an item and a metric
together. Once it has that many, new ones it reports are dropped; the ones already
known keep reporting.

## Forgetting an item

Forgetting tells Pulsix that an item is gone for good. It removes the item's current
values, its rule states and state history, and its entry in the list of seen items.
Its open alerts close with the reason *forgotten* (notifications treat that like a
resolve). Its graphs stay until normal retention. If the item reports again, it comes
back as a new item.

**Automatically.** An item that delivered nothing for seven days by default while its
host kept reporting is forgotten. The host counts as still reporting when another item
of the same check still reports (say, another disk), when the host's agent is still
connected, or — for a host without an agent — when any of its checks still reports.
So removing a check, or one disk of several, lets its items go after the period, while
a host that is offline keeps all its values; a host whose agent is offline keeps its
values too, even when checks from the Pulsix server keep running against it. The check
runs every hour on one server, the first time one hour after the server starts. The
administrator can change the period (at least two days) or turn this off with
`PULSIX_ITEM_EXPIRY` (see
[Environment variables](/pulsix/admin/configuration/environment-variables/)).

The same period applies to a single value of an item that is still reporting: a value
the item stopped sending (shown as *No longer reported*) is forgotten once it is that
much older than the item's newest real reading. Its rule states and state history go
with it and an alert still open on it closes as *forgotten*; the item and its other
values stay. With a period shorter than three of a check's intervals, such a value can
be forgotten before it is ever shown as *No longer reported*.

**By hand.** On the host page, a **Forget** action appears on an item once all of its
values are stale. A confirmation asks first, and the action is recorded in the audit
log. It is not offered on rows for the whole host; those are left to the automatic
expiry. It needs the same role as item decisions (operator and above). Through the
API: `DELETE /api/v1/orgs/{org}/hosts/{id}/items?check_key=…&item=…` answers 204, or
404 when there is nothing to forget, and 400 when `item` is missing or a parameter is
repeated. An empty `item=` means the item of the whole host.

A row marked *No longer reported* has its own **Forget**, which removes only that value
and keeps the item and its other values — also on rows for the whole host. Through the
API, add `&metric=…` to the same request. It answers 409 when that value is the item's
last one (forget the item instead), 404 when there is nothing to forget, and 400 when
`metric` is empty or repeated.

Forgetting is not ignoring: a forgotten item that reports again is watched as usual,
while an [ignored](#ignoring-an-item) one stays out of sight.

## Ignoring an item

Deciding to ignore an item does not stop measuring it. A backup volume that is
deliberately kept at 95 % full still has a growth curve worth reading; what you don't
want is the verdict. So an ignored item keeps producing readings and graphs, and
simply has no state: its row reads **ignored** instead of a colour, it is not counted
in the fleet overview, and it cannot turn a host red.

Switching it back on — a **watch** decision — gives it a state again from that moment
on. It does not retroactively claim to have been healthy while nobody was judging it.

Ignoring is independent of [rules](/pulsix/user/rules-and-states/): a rule can still
be bound to an item that is ignored, it simply produces no state while the item stays
ignored.

## Decisions

A **decision** is either **ignore** or **watch**, naming one item exactly or a
[pattern](/pulsix/reference/item-pattern-syntax/) that can match several, and always
carries a **note** — the only place the reason lives, and what the next person reads
before they dare switch something back on.

A decision names a check key as well as an item, and any check key works: an item of a
copied disk check under another key can be ignored or watched like one of the default
check. In the Items tab dialog, **Check** lists the check keys your hosts report; type to
find one, or type any other key and choose *Create "…"* to use it. A decision for one
host names that host, found by typing its name.

A decision on a plugin's own key covers every check of that plugin, as rules do: an
ignore on `disk` also covers the same item of a copy under another key such as
`disk-data`. A decision on the copy's own key covers only that copy and wins over the
plugin's. On the host page, an item decided by the plugin's decision says so (*via the
plugin's decision*). If a check's key happens to be the name of another plugin (a
`http` check under the key `tcp`), a decision on that key also covers every `tcp`
check.

A decision belongs to the whole organization or to a single host, and **the host
wins**: a host-level decision governs over an organization-level one for the same
item, even when the organization's decision names the copy's own key. Within the same
scope, a decision on the check's own key beats one on the plugin's key, and **an exact
name beats a pattern**.

This is what lets an organization ignore `/mnt/scratch-*` across the fleet while one
host says "watch `/mnt/scratch-db` anyway" — the host's decision outranks the
organization's. The host page shows which decision decided a given row and where it
came from, so you never have to guess whether something was silenced here or
fleet-wide.

## Patterns

A pattern uses `*` for any run of characters; every other character means itself, and
it must match an item's whole name, not just the start — see the [pattern syntax
reference](/pulsix/reference/item-pattern-syntax/) for the full rules and more
examples.

Before a pattern decision is saved, the dialog previews how many items it would match
today and lists them, up to the first 200. A pattern that catches more than you meant
silently stops watching things somebody wanted watched, so when it matches more than the
preview lists in full, the save asks for a second, explicit confirmation that names the
total.

## Two places to decide

- **From the row on the host page**, where you already are when you notice something
  — this creates a decision for that one item on that one host.
- **From the Items tab** under *Checks*, for tidying a whole fleet at once — this is
  also where patterns are written. The list can be filtered by verdict and check. Its
  *Target* column names the host of a host decision by its name. A press on a decision's
  row opens it, its **⋯** menu has *Edit* and *Delete…*, and **New decision** is
  disabled, with a note saying why, until an agent has reported its first metric.

## What gets refused

- A decision marked as an exact name but containing `*` is refused: you almost
  certainly meant a pattern, and silently matching nothing would be unkind.
- An organization-wide **watch** decision is refused. Watching is already what
  happens by default, so it would have no effect — **watch** exists only to overrule
  an organization's **ignore** on a single host.

## Who can see and change this

| Role | Items and decisions |
|---|---|
| Viewer | Sees every item, every decision, and which decision governs each row |
| Operator and above | Also creates, edits and deletes decisions |

This is the same bar as rules: reading the fleet needs nothing special, changing what
counts as a problem does.
