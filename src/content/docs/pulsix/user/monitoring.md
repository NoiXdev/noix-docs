---
title: Monitoring and checks
description: What Pulsix measures on a host, how to change it, and how to read the values and graphs.
sidebar:
  order: 5
---

A **check** is one measurement Pulsix takes on a host at a fixed interval — how busy
the processor is, how full a disk is, whether a service is running, whether a web page
answers. Most checks a host measures itself, through the
[agent](/pulsix/user/agents/), and sends the readings to Pulsix; a few the Pulsix
server takes from outside (see [Web and port monitoring](#web-and-port-monitoring)).
Pulsix stores the readings and shows them as current values and as graphs.

:::note[What monitoring does today]
Pulsix **measures, judges and acts**. [Rules](/pulsix/user/rules-and-states/) turn a
reading into *ok*, *warn*, *crit* or *unknown*, and a sustained *warn* or *crit* opens
an [alert](/pulsix/user/alerting/), which can be acknowledged, snoozed and silenced.
[Alert routes](/pulsix/user/notifications/#alert-routes) decide who hears about it,
by e-mail or webhook.
:::

## What is measured

Every new organization starts with six checks, applied to every monitored host:

| Check | What it reports | How often |
|---|---|---|
| `cpu` | Load average over 1, 5 and 15 minutes, and processor usage in percent | every minute |
| `memory` | Memory used in percent, memory still available in bytes, swap used in percent | every minute |
| `disk` | Per mount: space used in percent, free bytes, and inodes used in percent | every 5 minutes |
| `service` | Per unit: whether it is `active`, `inactive`, `failed` or `activating`, and `unknown` for anything else — a unit the host does not know, and also one that is shutting down, which is reported as unknown rather than as a state of its own | every minute |
| `network` | Per interface: bytes, errors and dropped packets per second, received and sent | every minute |
| `uptime` | Seconds since the host started — a rule such as `uptime.seconds < 600` catches a restart | every 5 minutes |

The `service` check starts with a single unit, `sshd` — the one service every host
Pulsix reaches over SSH must be running. Which services matter beyond that differs
from fleet to fleet, so add yours (see [Changing what is
measured](#changing-what-is-measured)).

These six are a starting point, not a limit on what Pulsix will ever measure; the
[plugin reference](/pulsix/reference/checks/) lists what each one takes and
what is planned.

## Reading a host

Open a host and look at its **Checks** tab. Each check is one row of a table, with its
key, what kind of check it is, **where it comes from** (the organization, a monitoring
group by name, or this host), how often it runs, its status and its key value. The
arrow at the start of the row opens a panel below it (Escape closes it) with:

- one line per reading. A whole-host reading is named by the metric alone
  (`cpu.used_pct`); a reading that belongs to a mount or a unit is named by both
  (`/var disk.used_pct`, `sshd service.state`). Every mount or unit a check names
  this way is also a discovered [item](/pulsix/user/items/), which can be ignored.

Each reading also carries a state — *ok*, *warn*, *crit* or *unknown* — decided by
whichever [rule](/pulsix/user/rules-and-states/) applies to it. A reading no rule has
judged yet reads **not yet evaluated**; a host with nothing measured at all reads **no
data**. *Rules* on a reading unfolds the *effective rules* behind its state: which rule
decided it, where that rule came from, and the rules it outranked.

Things a reading can say instead of a number:

| Marker | Meaning |
|---|---|
| **stale** | No new reading for more than three of the check's own intervals. The number beside it is the last one that arrived — treat it as old, not as current. |
| **No longer reported** | The check still reports this item, but not this value any more — for example after a change to the check's settings, or a value a disk stopped stating. Shown greyed out with its last value; it is not judged, does not count towards the host's state, and an alert open on it closes as *stale*. It is forgotten automatically after the item expiry period, or at once with **Forget** on the row. |
| **collection failed** | The host tried and could not measure this, and says why. The last known number is deliberately *not* shown in its place. |
| **value is not a finite number** / **value is out of range** | The check produced a number Pulsix cannot keep (infinite, undefined, or beyond ±10¹⁰⁰). That is a fault in the check, not a reading; it is shown in place of the number like a failed collection. |
| **No reading yet** | The check is known but has not reported for the first time — normal for the first minutes after an agent is installed, and for a disk check for its first five minutes. |

If the host is not **monitored**, the Checks tab shows a *Monitoring is off* notice
instead and nothing is measured. Turn the Monitored capability on, with an agent
installed, and the readings start arriving.

### Local checks

A check can also be defined on the host itself, in the `checks:` section of its
[`agent.yaml`](/pulsix/reference/agent-configuration/#checks-defined-on-the-host). These
appear after the other checks, with the source **Defined on the host**. You cannot edit,
disable or override them in Pulsix: change the file on the host and the check follows within
about a minute. Everything else works as for any check: readings, graphs, [rules](/pulsix/user/rules-and-states/)
that apply to its metrics, and forgetting an item.

If the agent could not use part of the file, the host's **Agent** card lists the reasons under
**Problems with local checks**, for example an entry with an unknown plugin, or a local check
that is not run because a check from Pulsix has the same key. A local check that the
Pulsix server does not accept, usually because the agent is newer than the server, shows
there as *ignored by the server* with the reason. On a host that is not monitored
the readings are stored but neither judged nor shown.

### Graphs

Every numeric reading has a **Graph** button. It opens a chart over the last hour; the
**Range** choice switches between **1 h**, **24 h** and **7 d**, and it keeps updating
while open. Only one graph is open at a time. The **last 30 days** and **last 90 days** are offered when the organization keeps
measurements that long (see [How long readings are kept](#how-long-readings-are-kept));
they show about 168 points, so one point stands for several hours. Discrete readings such as a service's state have no graph — there is no line to
draw through `active` and `failed`.

Where a rule judges the reading against a limit (`>`, `>=`, `<` or `<=`), the
graph draws it as a dashed line, *warn* in amber and *crit* in red, with the bad side
shaded; a rule's *clears at* value is a thin grey line, labelled on the graph. Screen
readers hear the lines and their values as one sentence after the graph. Rules
written as an expression, or that compare for equality, draw no line. A check measured
from several probing points gets a **Probing point** choice, *Combined* or one point;
those graphs, and the all-items chart, draw no limits. Where the agent recently had to
drop results, the line breaks at the start of that gap. If a chart cannot be loaded, it
says so and the rest of the page stays usable.

Graphs are per host and per reading. The [fleet
overview](/pulsix/user/rules-and-states/#the-fleet-overview) lists every host's state,
but a graph across several hosts is not built yet.

### All items

Some checks report the same reading for several items: the receive rate of every
network interface, the used space of every disk, the CPU of every guest, every
temperature sensor. When you open such a check on the host's **Checks** tab, an **All
items** block appears below its readings, with one entry per such reading, for
example *Receive rate · 4 items*. Its **Chart** button opens one chart for all the
items. The entry appears only for a numeric reading that at least two items report.
Counts such as restarts or errors, state values, fixed values such as a total size or a
temperature limit, and readings that exist only once per host have no All items
chart.

The chart offers the same ranges as a single graph: 1 h, 24 h and 7 d, plus 30 d and
90 d when the organization keeps measurements that long. It refreshes while open, and
longer ranges refresh less often: every 30 seconds at 1 h, every 60 seconds at 24 h,
every 2 minutes at 7 d and every 5 minutes at 30 d and 90 d. Use **Chart mode** to
choose how the items are drawn.

**Each item** draws one line per item. At most ten items are drawn: the ones with the
highest peak in the chosen range. If there are more, a note says so, for example
*Showing the 10 items with the highest peak; 3 more items not shown.* The legend below
the chart names every line. Click a name to hide or show its line. An item keeps its
colour: the colour follows the item's name, not its rank, so it does not change when
another item enters or leaves the top ten. Different items can occasionally share a
colour, and the legend tells them apart.

**Combined** draws a single line across all items. **Combine with** picks how:
*Sum*, *Average*, *Minimum* or *Maximum*. In each time slot every item is first
averaged on its own, and the items are then combined, so an item that reports often
does not weigh more than one that reports rarely. The default depends on the kind of
reading:

| Reading | Default |
|---|---|
| Rates and byte counts (traffic, throughput, used bytes) | Sum |
| Capacity percentages (disk, inode, pool and storage fill, wear) | Maximum |
| Load percentages (CPU, busy workers, connection use) | Average |
| Temperatures | Maximum |

Where the worst item matters more than the total, the default is the maximum or, for
remaining spare capacity, the minimum. You can change the fold at any time.

CPU is measured for the whole host, so there are no per-core lines yet. For a check
probed from several locations, the chart shows the combined result, not each location.

## Changing what is measured

Open **Checks**. The head of the page names the four parts of the section (*Checks*,
*Monitoring groups*, *Rules* and *Items*) as links, with the open page's summary under the
title and its **New …** button at the head's end (right under the title on a phone). The
list shows every check definition in the organization by key, what it binds to, how often
it runs and whether it is on, and can be searched and filtered by plugin and state.
**New check**, a press on a row, and *Edit* in a row's **⋯** menu open a dialog that
takes:

| Field | What it decides |
|---|---|
| **Plugin** | What is measured: one of the [checks](/pulsix/reference/checks/), such as `cpu`, `disk` or `http`. Type part of its name to find it; the plugins that run from the Pulsix server rather than on the host say so under their name |
| **Key** | The name the check appears under. Defaults to the plugin's name, and this is what makes overriding work — see below |
| **Parameters** | What the plugin takes, in the order its page lists them (for a web check the URL comes first), short fields two to a row; for example `disk` takes a list of mounts (empty means every real filesystem), `service` the list of units, one per line, and `cpu` and `memory` take none |
| **Interval** | How often, in seconds, from 10 seconds to 24 hours. A whole number of minutes or hours is read back beside it, for example *= 5 min* for `300` |
| **Binds to** | The whole organization, a monitoring group, or one host. The host is found by typing its name; the cross in the field clears it, and the dialog asks for one before it saves |
| **Enabled** | Off keeps the definition but stops measuring it wherever it applies |

The checks that run from the Pulsix server (web, port, ping, certificate and name-lookup
checks) also have **probing points**: a switch for *Probe from the Pulsix server* and a
picker for the monitoring groups whose agents probe too; see [Vantage
points](/pulsix/reference/checks/vantage-points/).

While a save runs, the dialog's fields are locked. If the save is refused, the reason
shows in the dialog, on the field it is about when there is one (an
[assertion](/pulsix/reference/checks/assertions/) shows it on its own row), and the cursor
goes back to that field. A viewer sees the list, but its rows open nothing and have no
menu.

A change reaches the hosts it affects within seconds; a host whose agent is offline
picks it up when it reconnects.

### Which definition wins

A host can be covered by several definitions with the same key — one for the whole
organization, one from a group it is in, one written for it alone. **The narrowest
one wins:**

```
this host  >  monitoring group  >  the whole organization
```

Between groups, [nesting and priority](#nested-groups) decide. Only one definition per key ever runs on a host, and the
host's Checks section names the one that did.

That is how you retune a single machine without touching the rest: leave the
organization-wide `cpu` check at a minute and add a `cpu` check bound to that host at
fifteen seconds. Give the narrower one a *different* key and you get a second,
independent check instead of an override — both run.

### The starting set

The six checks every organization starts with are tagged **seed** in the list. You
can change their interval, their parameters and whether they are enabled, and you can
override them per group or per host — but not rename them or change which plugin they
use, because that is what the whole organization's hosts already report under.
*Copy* in a seeded check's **⋯** menu opens the same dialog on a fresh definition, which is
the way to make a variant with its own name.

*Delete…* works on a seeded check like any other, and it does not come back on its
own. Turning it off with **Enabled** is usually what you want instead: the definition
stays visible, so the next person can see the check exists and was switched off
deliberately.

### Checks shared by the installation

If your installation is run by a service provider, some checks in the list may
be marked as managed by the installation instead of **seed** or your own. What
is measured, its key, its parameters and its interval are theirs to maintain,
and a change they make reaches every organization on the installation —
including yours — the same way a change to your own check reaches your hosts.

What stays yours is **where it applies and whether it is on**: rebind it to a
group or a host, or switch it off for your organization, exactly as you would
for any other check. None of that affects any other organization, and nothing
you do here can be undone from outside your organization — the installation
can change what the check measures, never where you have put it or whether
you have it on. *Copy* works on a shared check the same way it does on a
seeded one, for building your own variant with its own key. *Delete…* is not offered:
removing it entirely is the installation's call.

## Monitoring groups

A **monitoring group** is a named set of hosts with a priority. Its hosts are the
hosts its [tag selector](/pulsix/reference/selector-syntax/) matches, **plus** hosts
you add by hand, **minus** hosts you exclude by hand. Checks, rules and alert routes
bind to it — "every host tagged `role=db` measures these disks every 30 seconds" — and
a [maintenance window or
silence](/pulsix/user/maintenance-windows/#what-a-window-covers) can target it. All of
them, probing from a group's agents and the fleet view's group filter included, use
the same hosts, as they are right now.

Open **Checks → Monitoring groups**, give the group a name, write the selector, and
the page tells you immediately how many hosts the group has and which ones. A host the
selector matches joins the moment its tags match and leaves when they stop, so a newly
enrolled machine is covered as soon as it is tagged. The selector may also be left
empty, for a group of hand-picked hosts only. Each row's **⋯** menu has *Hosts*,
*Edit* and *Delete…*; a press on a row opens *Edit*.

The list is a tree: a group with child groups has an arrow before its name that folds
and unfolds them (with the keyboard, the left and right arrow keys do the same). While
you search, the matching groups are listed flat, each with its path, such as
*production / web*. The list is paged by top-level groups: each page holds a number of
top-level groups with every group under them, and the footer counts them, for example
*1–25 of 30 top-level groups*. On a phone the tree scrolls sideways; search results
show as cards.

A selector can also pick [hosts from Terraform](/pulsix/user/terraform/hosts/), by their
origin or by the groups the state gives them: `host.source = terraform`, `host.tf_group = web`.
A host from Terraform that the state no longer lists leaves monitoring, whatever its
Monitored switch says: no group measures it any more, its open alerts close as *removed
from Terraform*, and the group's *Hosts* list shows it as not monitored. It is monitored
again only if the state lists it again before it is deleted, or once it is detached from
Terraform. While an apply that deletes or replaces something runs, the alerts of the
workspace's hosts are muted; see [While an apply
runs](/pulsix/user/terraform/hosts/#while-an-apply-runs).

*Hosts* lists every host of the group with why it is there — *via selector*, *added*
or *excluded* — and lets you add any host, exclude one the selector matches, remove an
added one, or include an excluded one again. Changes apply at once and are recorded in
the activity log. Excluding wins: an excluded host stays out even if the selector
matches it later. A host to add or exclude is found by typing its name. A viewer can open
*Hosts* too, from the row menu or with a press on the row, and sees the list without
the buttons that change it. Deleting a host removes it from every group's hand-made entries;
deleting a group removes its entries.

**Priority** matters only when two groups that are not above or below each other bind
a check with the same key to the same host: the higher priority wins, and between
equals the older group does. Leave it at zero until you actually have overlapping
groups.

### Nested groups

Groups can be nested. Choose a **Parent group** when you create or edit a group
(*None (top level)* keeps it at the top). A tree of groups can be five levels deep, and
a group can never be placed under itself or one of its own children. The list only
offers parents that keep the tree valid.

With a parent set, **Membership** decides how the group's selector and added hosts are
read:

- **Only hosts of the parent group:** they count only for hosts that are directly in the
  parent group. The child is a narrowing of the parent.
- **Independent:** they decide on their own. The members still count for the parent
  group.

A group with no selector and no hosts of its own works as a **folder**: it only holds
child groups. A child placed under a folder defaults to *Independent*, because *Only
hosts of the parent group* would leave it empty, and the dialog says so.

**Membership.** A host in a child group is also a member of every group above it.
Excluding a host on a group removes it from that whole branch: the group and all the
groups under it.

**What adds up.** Everything that binds to a group reaches the hosts of its child
groups too: check definitions, rules, [maintenance windows and
silences](/pulsix/user/maintenance-windows/#what-a-window-covers), [alert
routes](/pulsix/user/notifications/), [status page group
components](/pulsix/user/status-pages/), personal notification settings, a [vantage
group](/pulsix/reference/checks/vantage-points/) (a parent used as one gains its
children's agents for probing) and the [fleet](/pulsix/user/rules-and-states/#the-fleet-overview)
group filter.

**What overrides.** When more than one group binds the same check key or the same rule
metric to a host, Pulsix decides in this order:

1. A rule for a specific probing point beats one for every probing point.
2. A child group beats its ancestors.
3. Between groups that are not above or below each other, the higher priority wins,
   then the older group.
4. Conflicts are shown: when tied groups of equal priority hold rules that judge
   differently (another threshold, clear condition or duration), the older group wins
   and the host's checks mark the entry as a conflict. Writing the same rule with
   different spacing is not a conflict.

Rules and checks bound to a host or to one item still beat every group.

**Switching a rule off.** A disabled rule in a nested group means "no rule here" for
that group's hosts: the rules of its parent groups and the organization-wide rule no
longer judge that metric for them. A disabled rule in a top-level group has no effect
on its own. A rule switched off for one probing point also blocks the group's own rule
for every probing point, its parents' rules and the organization's rule.

For example, "Linux servers" warns at 80 % CPU. "Linux servers / Build" can bind its own
CPU rule at 95 %, which overrides the parent's for the build machines only, and
inherits every other rule. If it binds the same rule switched off, the build machines
get no CPU warning at all, while the other Linux servers still warn at 80 %.

**Where to see it.**

- **Checks → Monitoring groups** is a folding tree. Member counts include child groups,
  with the direct count next to it.
- *Hosts* marks hosts that come from a child group as *from a child group*, with *via*
  and the child's name, and an added host that the parent group keeps out as *outside
  the parent group*.
- A host's Checks section has a **Monitoring groups** card listing the host's groups by
  path.
- In that section, checks and rules name the group path they come from, say *overrides*
  and the group they displaced, and carry a **Conflict** badge with the tied groups
  named beside it. Rules switched off by a group are listed under *Rules switched off
  by a group*.
- The dialog of a group rule lists the hosts where that rule is in a conflict.

**Deleting a group** moves its child groups up one level; they are not deleted.

**For API users.** Groups take `parent_id` and `membership_mode`. In an update, leaving
either out keeps the current value; sending `null` moves the group to the top level or
resets the mode to its default. Do not nest groups until every Pulsix server instance
runs a release with this feature.

A group that a check uses as a [vantage point](/pulsix/reference/checks/vantage-points/)
cannot be deleted: *Delete…* is refused and names the checks. Take the group out of
those checks first.

Monitoring groups are separate from inventory groups. Inventory groups organize what
playbooks do; monitoring groups organize what is measured.

## When a host goes quiet

An agent that loses its connection **keeps measuring**. It holds the last 15 minutes
of readings and sends them when it gets back, with the times they were actually
taken — so a short outage of the Pulsix server, or of the host's network, leaves a
gap in the graph of at most that window, not a gap for the whole outage.

If it stays cut off for longer, the oldest readings are dropped, and Pulsix tells you so:

- The **Agent** card on the host's *Connection* tab has a **Dropped results** row: how
  many of the host's own check results, and how many results of web and port checks it
  runs for other hosts, the agent had to drop. The counts run from the agent's last
  start, which the row names; after a restart or an update they begin again from zero.
  *Not reported* means the agent is too old to report this, or has not checked in yet —
  update the agent to see it.
- When the agent recently dropped check results, the host's *Checks* tab says how many
  and from when to when. The graphs break their line where that span starts. The note disappears
  30 days after the loss.

Readings older than three of the check's intervals are marked *stale*. A host that
never returns keeps its history and stops gaining new points. An item that is gone
while its host keeps reporting is [forgotten](/pulsix/user/items/#forgetting-an-item)
after seven days by default; a host whose agent is offline keeps its values.

An agent that has just come back does not count as proof that the host is reporting
again: after an upgrade of the Pulsix server, and after an agent has been silent for more
than 24 hours, the agent is not counted for about 24.5 hours. During that time an item
is not forgotten automatically when its whole check has stopped reporting on a host with
an agent, so a check with a long interval has time to report again first. Items of hosts
without an agent, and items whose check still reports other items (another disk, say),
are forgotten as usual, and so is everything once the time has passed. A certificate
renewal and shorter silences do not start the pause. An item that is really gone is
forgotten that much later.

When you take an item off a check's list (a mount, an interface, a service, a database, a
sensor, a disk or an array), Pulsix stops judging it: it no longer counts towards the host's state,
and an alert open on it closes as *stale*. Its last values stay on the host page until
the item is [forgotten](/pulsix/user/items/#forgetting-an-item).

The same holds for a single value an item stops sending while its other values keep
arriving — removing `body_contains` from a web check, say, or a URL that changed from a
name to an address (no DNS time any more). Once that value is more than three of the
check's intervals behind the item's newest reading, it is shown as *No longer reported*,
it is no longer judged and an alert open on it closes as *stale*. Until then it reads
*stale* and *unknown* like any other old value. Only a real reading counts as the item's
newest: when a collection fails (a disk the agent cannot open, say), the other values of
that item stay *unknown* and their alerts stay open. A value that stops because the check
itself is down (a web check's timings while the site does not answer) behaves the same,
while the check's own *up* and failure readings carry the outage.

## When a client is off

A [client](/pulsix/user/hosts/#servers-and-clients) is a host that is off by design.
While its agent is offline (no contact for three of its heartbeat intervals, at
least 90 seconds), Pulsix **freezes** it:

- its checks keep the state they had and nothing turns *unknown*;
- no host-wide alert opens. One that opened while the client was on stays open, and
  acknowledged, through the shutdown and the next start; one that the shutdown itself
  caused (a client switched to client while off, or one that went unknown only after
  its last contact) closes as *stale*;
- alerts on single checks stay open as they are, and an escalation already running on
  one continues, since a full disk stays full while the client is off;
- the host shows **Off**, with when it was last seen and its last state, and its
  checks page says the readings are from before it went off. You cannot forget an
  item of an off client, because it is only off, not gone.

A client that is shutting down still counts as in contact for three of its agent's
heartbeat intervals (at least 90 seconds), so a host-wide alert opens for a client only
after its state has been unknown for that long.

When the client is back, it is judged normally, with one difference: a reading is
counted as stale from the start of the client's current online period at the
earliest. A check that runs hourly and was last read before the evening shut-down is
therefore not *unknown* the moment the notebook starts up.

A client without an agent behaves like a server, because nothing tells Pulsix it is
off. Synthetic checks that Pulsix itself runs against a client, such as a ping,
are frozen along with it.

### The warning for a client that stays away

A client that is off for days is usually fine, but one that has not been seen for a
long time may have been lost, or its agent removed. Pulsix can warn about that: when a
client's agent was last seen more than **N days** ago (14 by default), a host-wide
alert with severity *warn* opens, reading "not seen since" and the time of the last
contact. It replaces an open unknown host-wide alert of that client (which closes as *stale*),
so there is one host-wide alert per host. It closes by itself when the client is back. The alert is raised when the
limit passes, or at once if you change a host to client after it has been away longer.
Set the number under *Settings → Organization → General → Monitoring*
(see [Settings](/pulsix/user/team-and-roles/#settings)); 0 switches the warning off.

## How long readings are kept

Readings and state history are kept for **90 days** unless the operator or the
organization chose otherwise: the operator sets the longest time for the installation
and an organization admin can choose a shorter one (30, 90 or 365 days) under
*Settings → Organization → General → Monitoring* (see
[Settings](/pulsix/user/team-and-roles/#settings)). Graphs cover the last hour, day, week,
and, where the retention reaches that far, 30 and 90 days. Longer, coarser history is
planned, not built; the [retention page](/pulsix/admin/configuration/retention/) has the
details.

## Who can see and change this

| Role | Monitoring |
|---|---|
| Viewer | Sees the Checks page, the monitoring groups, and every host's readings and graphs |
| Operator and above | Also creates, edits and deletes check definitions and monitoring groups |

What is measured on a host is part of seeing the fleet, so reading it needs nothing
special. Changing it is the same bar as changing a host.

## Web and port monitoring

Six checks run on the Pulsix server instead of on the host: `icmp` (ping), `tcp` (a
port, optionally with the greeting the service sends), `http` (a web page or API, with
its status code, response time and an optional text it must contain), `tls` (the
certificate, including the days until it expires) and `dns` (whether a name
resolves, optionally to an expected answer) and `snmp` (a device's values and
interfaces over SNMP, see [SNMP checks](/pulsix/reference/checks/snmp/)). They need no agent, so a host with
**monitored** switched on and an **address** — a switch, a printer, a website — is
watched by them alone.

Add them like any other check, with **plugin** set to one of the six. The form suggests
the plugin name as the key; you can use any other key, and alert rules apply to the
check all the same. In a URL or name, `{address}` stands for the host's address, so one
check bound to a monitoring group covers every host in it:

- `http` with **url** `https://{address}/health` and **body contains** `ok`
- `tls` with the default port, and a rule `tls.cert_expiry_days < 14` as a warning
- `tcp` with **port** `22` and **expect** `SSH-`

A failed attempt — refused, timed out, no reply — reads `….up = 0`, which a rule such
as `http.up == 0` turns into an alert. Nothing of this kind is set up for a new
organization. To probe from several places, choose monitoring groups under *Probing
points* in the check form (*Probe from the agents of these groups*) and set *The check is
down when*. The [plugin reference](/pulsix/reference/checks/server-checks/)
lists every parameter and reading, and which addresses are never checked.

An agent that probes for others sends results that wait for delivery together, so
many small probes keep up with what Pulsix accepts even over a slow connection. It
keeps its interval as an upper limit, not a promise.
When it produces probe results faster than Pulsix accepts them, or while it sends
the results it kept during an outage, it skips rounds instead of queueing them. Its
own log then shows a warning, at most once a minute, with the number of skipped
rounds and the longest wait for delivery. A long wait means Pulsix is the
bottleneck. A short wait means the agent has more probes assigned than it can run
at their interval. Right after a long outage, the probe history of that agent can
have a gap of up to about a minute while it sends what it kept.

## Watching Docker containers

The `docker` check shows each container on a host with its state (`running`, `exited`,
`restarting` and so on) and its health, plus how often it has restarted and its last
exit code. It is not part of the starting set, because most hosts do not
run Docker: add a check with **plugin** `docker` to the hosts, or to a [monitoring
group](#monitoring-groups) of the hosts, that do. The form offers three fields:

- **Containers**: *All containers* (the default) or *Only labeled containers*.
- **Label**: a label key, or `key=value`. Empty means `pulsix.monitor=true`.
- **Docker socket**: leave it empty unless the engine is somewhere unusual; see the
  macOS note below.

Which containers are watched is yours to choose, by labelling them. With *All
containers*, everything is watched and a container opts out by setting the label's key
to `false`. In a Compose file:

```yaml
services:
  web:
    image: example/web
    # watched, nothing to add
  scratch:
    image: example/scratch
    labels:
      pulsix.monitor: "false"   # left out
```

With *Only labeled containers*, nothing is watched until a container opts in:

```yaml
services:
  web:
    image: example/web
    labels:
      pulsix.monitor: "true"    # watched
  scratch:
    image: example/scratch      # not watched
```

Pulsix only reports; [rules](/pulsix/user/rules-and-states/) decide what is a problem.
Four to start with:

- `docker.state == "exited"` — a container has stopped.
- `docker.state == "exited" and docker.exit_code != 0` — a container has stopped with
  an error. The exit code is reported in every state (`0` while the container runs),
  so on its own it would also match a container caught in the middle of a restart.
- `docker.health == "unhealthy"` — a container's own health check is failing.
- `rate(docker.restart_count, 10m) > 0` — the restart count rose within the last 10
  minutes, which catches a container stuck in a restart loop. (`rate` is the change per
  second between the first and last reading in the window; see [Rule expression
  syntax](/pulsix/reference/rule-expression-syntax/).)

`docker.health` reads `none` for a container without a health check, so such a
container never matches the third rule.

**Docker Desktop on macOS:** the agent runs as a system service and may not find the
engine's socket at the usual `/var/run/docker.sock`. If the check reports that it
cannot reach the engine, put the socket's real path in **Docker socket** — see [the
docker check](/pulsix/reference/checks/docker/#docker-desktop-on-macos).

If the engine itself cannot be reached, the three counts show *collection failed* and the
containers' values turn *stale*. A container you remove on purpose stays listed with
its last values, marked stale, until it is [forgotten](/pulsix/user/items/#forgetting-an-item):
automatically after seven days by default, or at once with **Forget** on the host page.

**Hosts with many short-lived containers:** a CI runner, or `docker compose run`
without `--rm`, creates containers under new names all the time. Each one is forgotten
seven days (by default) after it is gone, so the list does not grow for ever. *Only labeled containers*
is still the way to keep the list to what you care about.

The agent on the host must be up to date: with an older one the check shows no readings
until the agent is updated. The [plugin
reference](/pulsix/reference/checks/docker/) has every parameter and
reading.

## Watching hardware

Four checks watch the machine itself: `temperature` (the sensors the system reports),
`smart` (disk health, from smartmontools, which you install on the host), `raid`
(Linux software RAID) and `zfs` (ZFS pools on Linux, which needs the OpenZFS tools on
the host). They are not set up for you: add a check with that **plugin** to
the hosts, or to a [monitoring group](#monitoring-groups), that have the hardware. The
agent on the host must be up to date; with an older one the checks show no readings
until it is updated.

Rules you might add:

- `smart.passed == 0` — a disk's own health assessment fails.
- `smart.reallocated_sectors > 0` — a disk has started to remap bad sectors.
- `raid.state == "degraded"` — an array has lost a member.
- `raid.devices_failed > 0` — an array has a failed member, also while it rebuilds
  (`raid.state` is then `recovering`, for example after a hot spare took over).
- `zfs.state != "ONLINE" and zfs.state != "EXPORTED"` — a pool is degraded, faulted,
  missing or otherwise not healthy; a pool in **optional_pools** that is exported is fine.
- `zfs.data_errors > 0` — a pool has files with permanent data errors.
- `zfs.scrub_age_days > 35` — a pool has not been scrubbed for five weeks.
- `temp.celsius > 85` — a sensor is running hot.

A failing disk is a reading, so these rules fire like any other; they do not wait for
a collection error. A sleeping disk is not woken: it reads `smart.power_mode =
standby`, and its other readings wait with their last state and alerts until it wakes,
so the host does not turn *unknown*. A ZFS pool that is imported only now and then
belongs in the check's **optional_pools**: while it is exported it reads `EXPORTED`
and its readings wait the same way.
On macOS, read the note about who can replace `smartctl` in the [plugin
reference](/pulsix/reference/checks/smart/#on-a-mac) before you add a
`smart` check. The reference also lists every reading and parameter.

## Watching databases

Three checks watch a database server: `postgres` (PostgreSQL), `mysql` (MySQL and
MariaDB) and `redis` (Redis and Valkey). They report whether the server answers, how
close it is to its connection or memory limit and how replication is doing. They are not
set up for you: add a check with that **plugin** to the hosts, or to a [monitoring
group](#monitoring-groups), that run the server. Name the check after its plugin
(`postgres`, `mysql`, `redis`); the rules below apply whatever key you choose.

The check needs to log in, and the login lives on the host, never in Pulsix: write a
secret into the host's `agent.yaml`, create a monitoring user with read-only rights on the
server, and put the secret's name in the check's **secret** parameter. [Secrets for the
database checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks)
has the fields and the `CREATE USER` statements. The agent on the host must be up to
date; with an older one the checks show no readings until it is updated.

Rules you might add:

- `pg.up < 1` — PostgreSQL does not answer; critical.
- `pg.connections_pct > 90` — PostgreSQL is close to `max_connections`; warning.
- `pg.replication_lag_seconds > 300` — a standby is more than five minutes behind;
  warning.
- `mysql.up < 1` — MySQL or MariaDB does not answer; critical.
- `mysql.replication_state == "stopped"` — a replica has stopped replicating;
  critical.
- `redis.up < 1` — Redis does not answer; critical.
- `redis.memory_pct > 90` — Redis is close to its memory limit; warning.

A server that cannot be reached reads `….up = 0` and every other reading of it shows
*collection failed* with the reason, for example `postgres: authentication failed
(SQLSTATE 28P01)`. The reason is one of a fixed set of texts and never the server's own
message. A missing secret is a different case and reads *unknown*, not 0. The [plugin
reference](/pulsix/reference/checks/#databases) lists every reading,
what is judged on a replica, and how the checks behave behind a connection pooler.

## Watching web servers

Four checks read a web server's own status page: `nginx`, `apache`, `caddy` and
`phpfpm` (PHP-FPM). They tell you whether the server answers and how busy it is, which
the CPU graph and an outside `http` check do not. Add a check with that **plugin** to the
hosts, or to a [monitoring group](#monitoring-groups), that run the server, and name it
after its plugin; the rules below apply whatever key you choose.

The status page is off by default in every one of these servers. Switch it on for local
requests first; the page of each check has the lines for its server:
[nginx](/pulsix/reference/checks/nginx/#switching-on-the-status-page),
[Apache](/pulsix/reference/checks/apache/#switching-on-the-status-page),
[Caddy](/pulsix/reference/checks/caddy/#switching-on-the-status-page) and
[PHP-FPM](/pulsix/reference/checks/phpfpm/#switching-on-the-status-page). A page that asks for a login is read with a [secret in
`agent.yaml`](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks).

Rules you might add:

- `nginx.up < 1` — nginx does not answer on its status page; critical.
- `apache.workers_busy_max_pct > 90` — almost every worker Apache may run is busy, new
  requests will soon wait; warning.
- `phpfpm.pools_down > 0` — a PHP-FPM pool cannot be read; critical.
- `phpfpm.listen_queue > 0` — requests wait for a free PHP-FPM process; warning.
- `phpfpm.max_children_reached_per_s > 0` — a pool hit `pm.max_children`; warning.

Reaching the page is judged like a database: when it cannot be read, `….up` is 0 and the
other readings of the check show *collection failed* with the reason, for example
`nginx: connection refused`. A missing secret reads *unknown*. The [plugin
reference](/pulsix/reference/checks/#web-servers) lists every reading
and what each page means.

## What is not here yet

Everything below is designed and planned, and none of it exists today. Rules and
states, discovery and per-item ignoring, alerts with acknowledging, snoozing and
silencing, and notifications all now exist — see [Rules and
states](/pulsix/user/rules-and-states/), [Items and decisions](/pulsix/user/items/),
[Alerting](/pulsix/user/alerting/) and [Notifications](/pulsix/user/notifications/).

### Checking from several places

The checks under [Web and port monitoring](#web-and-port-monitoring) can be probed from
agents in other networks as well as from the Pulsix server, so "the site is down" can be
told apart from "our line to it is down"; see [Vantage
points](/pulsix/reference/checks/vantage-points/). A rule can also [judge one
location on its own](/pulsix/user/rules-and-states/#rules-on-single-probing-points).
Probing from workers and a second look from another place before an alert are planned.

### Custom checks

A *script* check runs a command you provide on the host and reads its exit code and
output, so an existing check script keeps working. It understands the Nagios plugin
format and JSON. See [Script checks](/pulsix/reference/checks/script/).
