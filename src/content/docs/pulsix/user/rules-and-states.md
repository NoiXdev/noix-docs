---
title: Rules and states
description: Turn a measured value into ok, warn, crit or unknown — writing rules, where they apply, duration and clear values, and the fleet overview.
sidebar:
  order: 5.5
---

A [check](/pulsix/user/monitoring/) measures. A **rule** judges: it looks at one
metric and decides whether it is fine, a warning, or critical. Every reading now
carries a state next to its number, on the host page and across the fleet.

:::note[What this does not do]
A rule decides a colour and a row; a sustained *warn* or *crit* also opens an
[alert](/pulsix/user/alerting/). A rule itself sends no message; [alert
routes](/pulsix/user/notifications/#alert-routes) decide who hears about an alert.
:::

## The four states

| State | Meaning |
|---|---|
| **ok** | No rule matches, or the matching rule's condition is not met |
| **warn** | A warning-severity rule matches |
| **crit** | A critical-severity rule matches |
| **unknown** | Data that was arriving has stopped, or the host could not collect it |

`unknown` is not "nothing was ever measured" — it means a reading was there and is
now missing or broken. A metric nobody has judged yet reads **not yet evaluated**,
and a host with nothing measured at all reads **no data**. Neither of those is the
same as healthy, and the interface does not colour them as if it were.

## Writing a rule

A rule judges one metric with one severity. A disk rule at 85 % (warning) and a disk
rule at 95 % (critical) are two separate rules, not one rule with two thresholds.

Open **Checks → Rules**. **New rule** opens an editor with two modes that produce the
same result; so do a press on a rule's row and *Edit* in its **⋯** menu, next to
*Delete…*. Until an agent has reported its first metric there is nothing to judge, so
**New rule** is disabled and a note above the list says why.

The list shows the newest rules first, so a rule you just created is at the top. Click a
column heading to sort by that column instead. *Applies to* names a monitoring group by
its path, such as *Linux servers / Build machines*, as the rule's dialog does. The list
can be searched and filtered by severity and state.

### Form mode

| Field | What it decides |
|---|---|
| **Metric** | The reading the rule judges, e.g. `disk.used_pct` or `service.state`. Type part of its name to find it; each metric names the check that reports it |
| **Operator** | `>`, `>=`, `<`, `<=`, `==`, `!=` for a number; `==`, `!=`, `in` for a word such as a service state |
| **Value** | What the operator compares against |
| **Clear value** *(optional)* | See [Duration and clear values](#duration-and-clear-values) below |
| **For (seconds)** *(0 for none)* | The duration: how long the condition must hold before the rule takes effect. A whole number of minutes or hours is read back beside it, for example *= 10 min* for `600` |
| **Severity** | `warn` or `crit` |

### Expression mode

Write the condition out instead, for anything the form cannot express — several
metrics in one rule, arithmetic, or a comparison against a fact about the host:

```
avg(cpu.used_pct, 10m) > fact("cpu_count") * 0.8
disk.used_pct >= 90 or disk.inodes_used_pct >= 90
service.state in ("failed", "inactive")
```

Comparisons, `and` / `or` / `not`, arithmetic, the window functions `avg`, `min`,
`max` and `rate` over a time window, and `fact("…")` for a value the agent reported
about the host (such as its processor count) are all available. The full grammar and
more examples are in the [expression syntax reference](/pulsix/reference/rule-expression-syntax/).

The expression is checked a moment after you stop typing. When it is refused at a
particular place, that place is underlined in the editor and the reason is listed under
it with its line and column, such as `1:27` followed by the reason; a refusal on save
also puts the cursor on that line. A refusal that names no place shows under the editor.

**Switching from form to expression is one-way.** The editor says so before it
switches, because the way back only exists for as long as the expression still fits
what the form can say — add an `or` or a second metric and it no longer does. If the
rule has a clear value, switching removes it as well: an expression has no way to
carry one, so the editor names the clear condition it is about to drop and asks you
to confirm before it does. If the form cannot be turned into an expression (a rule
without a name, say), the dialog stays in form mode and says why at its top; correct
the form and switch again.

## Where a rule applies

A rule binds to the whole organization, to a [monitoring
group](/pulsix/user/monitoring/#monitoring-groups), to a single host, or to one item
on a host — one mount, one service unit. When more than one rule could judge the same
metric, **the narrowest one wins**:

```
one item  >  one host  >  monitoring group  >  the whole organization
```

A rule on a metric applies to **every check of that type, whatever its key**: a
`disk.used_pct` rule judges the disk check you copied under another key just as it
judges the default one, and a second `http` check on a host is judged by the `http.up`
rule. A rule bound to one item names the host, the check and the item; its **check**
is preselected to the plugin's key when the host runs that check, otherwise to the
host's first check of that type, and you pick another when the item belongs to a check
under a different key.

Between two groups, a child group beats its parent groups; between groups that are not
above or below each other, the higher priority wins, and between equal priorities the
older group does — the same order monitoring groups use for check definitions. A rule
for a specific probing point beats one for every probing point, and a disabled rule in a
nested group switches the rule off for its hosts. [Nested
groups](/pulsix/user/monitoring/#nested-groups) explains the full order.

A host's **effective rules** view (open a host and look at its Checks section) shows,
for every reading, which rule decided its state, where that rule came from, and every
other rule it outranked. A rule bound to an item the host no longer reports — a mount
that was removed, a unit that was renamed — still shows up here, marked **no longer
observed**, rather than silently disappearing.

An item an operator has decided to ignore shows here too, marked **ignored** instead
of a state — a rule can still be bound to it, it just produces nothing while the item
stays ignored. See [Items and decisions](/pulsix/user/items/) for ignoring, patterns,
and where a decision applies.

### Rules on single probing points

Web, port, ping, certificate and name-lookup checks can be [probed from several
places](/pulsix/reference/checks/vantage-points/). A rule normally judges their
combined result. Switch on **Judge each probing point separately** to judge every probing
point on its own instead — or pick one: *Pulsix server* or a single agent. For example:
"response time from the Frankfurt agent above 500 ms".

Each probing point that crosses the threshold opens **its own alert**, and the alert
says where it was seen from ("from <host>", "from the Pulsix server") in the list, the
detail and every notification. Rules on the combined result are unchanged, and the host's
colour keeps following the combined result: one slow or failing location does not turn
the host red. The verdicts per location show in the *Rules* column of the host's probing
point table.

- Time-window functions (average over 5 minutes and so on) work here too: they read
  only that probing point's own history, kept for 90 days. An agent whose clock runs
  behind by more than the window has an empty window, and the rule does not match for
  it.
- When a probing point goes away — its agent removed, offline long enough to be
  replaced, opted out of probing, or out of the monitoring group — its alert closes as
  stale. If it comes back within an hour, an acknowledgement carries over.
- A silence or maintenance window on the probing agent's own host also mutes that
  agent's alerts of this kind: while the probing point is being worked on, what it sees
  says more about it than about the target.

## Duration and clear values

A rule with a **duration** only takes effect once its condition has held for that
long — a single rough minute does not turn a host red. Recovery does not wait: the
moment a host is healthy again, it stops being red immediately. In the form the duration
is **For (seconds)**, with its reading beside it for whole minutes or hours (`900`
reads *= 15 min*); `0` means no duration.

A **clear value** adds hysteresis: a rule that triggers at 90 and clears at 80 stays
triggered for every value between the two, instead of flipping state back and forth as
a reading hovers around 90. A clear value only makes sense on a number — a word such as
a service's state does not straddle a threshold, so clear values are not offered for
those metrics.

A reading that changes state repeatedly in a short time is marked **flapping**, so you
can tell a genuinely unstable value from a single clean transition.

## Starter rules

A new organization begins with five rules, already on:

| Metric | Severity | Triggers at | Clears at | Duration |
|---|---|---|---|---|
| `disk.used_pct` | warn | ≥ 85 % | < 80 % | — |
| `disk.used_pct` | crit | ≥ 95 % | < 90 % | — |
| `mem.used_pct` | warn | ≥ 90 % | — | 10 minutes |
| `mem.used_pct` | crit | ≥ 97 % | — | 5 minutes |
| `cpu.used_pct` | warn | ≥ 90 % | — | 15 minutes |

There is deliberately **no rule on `service.state`**. Pulsix reaches every managed
host over SSH, so the seeded `sshd` check exists on nearly every host — a default rule
on it would turn a harmless oddity on one machine into a page at three in the morning.

These are ordinary rows, not a separate built-in layer: edit their thresholds, turn
them off, or delete them like any other rule, all from the row's **⋯** menu.

## The fleet overview

**Fleet** in the sidebar lists every host, worst state first, with counts per
severity. Filter by zone, monitoring group (a parent group includes the hosts of its child groups) or tag; the counts shown always describe
the filtered list, not the whole organization. The tag filter takes a single `key` or
`key=value` — it is not the full [tag selector](/pulsix/reference/selector-syntax/)
language that monitoring groups use.

## Limits

An operator will meet these as refusals, not as silent behaviour:

- An expression is capped in length and in nesting depth. A rule that is too long or
  too deeply nested is refused when you try to save it.
- An expression may only name metrics that belong to the same check as the rule's own
  metric — a rule on a disk metric cannot also read a memory metric, because it would
  then never match, so it is refused rather than silently kept.
- A clear value cannot be set on a word-valued metric such as a service's state.

## Who can see and change this

| Role | Rules |
|---|---|
| Viewer | Sees every rule, the effective-rules view on a host, and the fleet overview |
| Operator and above | Also creates, edits and deletes rules |

This is the same bar as checks and monitoring groups: reading the fleet needs
nothing special, changing what counts as a problem does.
