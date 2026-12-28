---
title: Hosts
description: Add hosts, choose whether they are managed, monitored or both, and organize them with tags.
sidebar:
  order: 2
---

A host is a server, virtual machine, device or endpoint that Pulsix knows about. Each
host has two independent capabilities:

| Capability | Meaning | Needs |
|---|---|---|
| **Managed** | Pulsix can run playbooks and commands on it | SSH access |
| **Monitored** | Checks run on it | An agent |

A Kubernetes node may be managed only; a machine you only watch may be monitored
only; a web server is usually both. The host list shows both capabilities and
lets you filter on them.

## The host list

*Hosts* lists every host with its zone, tags, capabilities, how many runs are active
on it and when it was last seen; *Agent version* and *Operating system* can be added as
columns. *Add zone* and *Add host* sit at the top. Filter the list with the search (it
matches the name or the address), the zone choice, the source choice (*All sources*,
*Manual* or *Terraform*), the chips (*Managed*, *Monitored*,
*With active runs*, *Group by zone*) or with a tag selector such as `role = db` and its
*Run* button; a selector Pulsix cannot read is refused below the box with the reason.
While anything is filtered, the active filters appear as pills with *Reset filters* and the
number of matching hosts, for example *30 hosts*. On a narrow screen everything but the
search folds behind a **Filter** button. Click a column name to sort, choose the page size
in the footer (*25 per page*, with *Page 1 / 2* beside it); see [Working with
lists](/pulsix/user/working-with-lists/#search-and-filters). The search and filters stay in
the address, so Back and reload keep them.

- **A press on a host's row opens its page**, and so does Enter on the row. The host's name
  is a link: Cmd-click or middle-click opens it in a new tab, and right-clicking the name
  gives the browser's own menu. The dot before the name
  shows the agent: green online, amber another status, an empty grey ring for no agent or
  a client that is off.
- **Active runs** shows, for example, **2 running** for a host with unfinished runs (queued,
  running or being cancelled). It is a link to the runs list filtered to that host's
  live runs; the row menu has *View active runs (2)* for the same.
- **Capabilities are shown as read-only labels** — "Managed" or "not managed",
  "Monitored" or "not monitored" — never as switches, so clicking a row can never
  change anything by accident.
- **The ⋯ menu** at the end of a row, or a right-click elsewhere on the row, offers *Open*,
  *Edit*, *Run command*, *Run template…*, *View active runs* (when the host has some),
  *Switch monitoring on/off*, *Switch management on/off*, *Detach from Terraform…* (on a
  host from Terraform) and *Delete…*. *Open* is a link:
  the browser's own menu on it opens the host in a new tab or copies the link. Opening
  the menu does not open the host. *Run command* opens the *Run command* dialog, which
  runs one shell command, with this host already picked; more hosts are found by typing
  their name (see [Ad-hoc commands](/pulsix/user/playbooks-and-jobs/#ad-hoc-commands)). *Run template…* starts a job
  template on this host only (see [Running a template on one
  host](#running-a-template-on-one-host)). Both are offered only on managed hosts (on a
  host that its Terraform state no longer lists they are disabled, with why), and
  entries your role may not use are hidden. *Delete…* asks first (see [Removing a
  host](#removing-a-host)).

With no hosts yet, the list says *Nothing here yet* with an **Add host** button; when
nothing matches the filters, *Nothing matches* with **Reset filters**.

### Grouped by zone

When the organization has more than one zone, the list is grouped by zone: each zone has
a header row with its name, its slug and how many hosts it has, then its hosts, in the
sort you chose. A zone without a matching host is left out. The **Group by zone** chip
turns grouping off or on again; your choice is saved with your account, so it applies in
every browser, and changing it goes back to the first page. While grouped, the *Zone*
column is hidden and cannot be sorted.

- **Health per zone.** After the count, coloured dots count the zone's hosts that match
  the filters by state: red for a host with an open critical alert, amber for one with
  another open alert, an empty grey ring for one that is not monitored or a client that is
  off, and green for the rest, as in the host's header. Acknowledged and snoozed alerts
  still count. Counts of zero are left out, and the dots show only to roles that may see
  checks.
- **Fold and unfold.** Click a zone's header, or its arrow, to fold its hosts away; click
  again to unfold them. Folding goes back to the first page. Folded zones are not
  remembered: a reload shows every zone open again.
- **Pages.** A page holds the chosen number of hosts from open zones; a folded zone takes
  no room, only its header shows. A zone that runs on to the next page repeats its header
  there, with its full count and *(continued)*. The footer counts only the hosts of open
  zones.

### Columns

*Columns* at the end of the filter bar opens a menu with a search and a checkbox per
column. *Host* is always shown. Drag a column by its handle to move it (or, with the
keyboard, Space to pick it up, the arrow keys to move it and Space to drop it). A column
you turn back on returns at the end. Columns that are hidden by default are marked *off*.
*Show all*, *Reset order* and *Reset* sit at the foot of the menu. Your choice is saved
with your account, like the grouping.

## Hosts from Terraform

A host can also come from a Terraform workspace: someone picked it in the workspace's
*Hosts* tab and pressed *Monitor*. Such a host carries a **Terraform** badge in the list
and in its page's header; to people who can read workspaces, the badge also names the
workspace and the resource address, and the page links the workspace. The workspace's
state keeps its name, address and groups current, its monitoring stops when the state
no longer lists it, and it is deleted after the workspace's window. The host page shows
that in callouts under the host's title.

*Detach from Terraform…* in the ⋯ menu makes it a manual host. It keeps its host key
pin, its group memberships, which become manual ones, and its history. See [Hosts from
Terraform](/pulsix/user/terraform/hosts/) for the whole flow.

## Servers and clients

Every host is a **server** or a **client**. A server is meant to be on all the time:
when its agent goes quiet, that is a problem, and Pulsix says so. A client is a
notebook or a desktop that is off by design, over the night, at the weekend or on
holiday. A client whose agent is offline is shown as **Off** with when it was last
seen and its last state, shown muted, and Pulsix does not judge it meanwhile: its
readings and alerts stay as they were and no host-wide alert opens. An escalation
already running on an open alert continues, because a full disk stays full while the
client is off. When it is back it is judged normally. See [When a client is
off](/pulsix/user/monitoring/#when-a-client-is-off).

Hosts you add are servers by default, and so are all hosts that existed before clients did;
nothing changes for them. Choose **Client** in the *Kind* field when you add or edit
a host. A client shows a small *Client* tag beside its name. A client without an
agent behaves like a server: nothing tells Pulsix it is switched off, so the form
reminds you of that when you choose *Client* on a host that has no agent.

A [monitoring group](/pulsix/user/monitoring/#monitoring-groups) can select by kind:
`host.kind = client` covers every client, with no tag needed.

## Adding a host

*Hosts → Add host* opens one dialog with everything a host needs to exist:

| Field | Meaning |
|---|---|
| **Name** | What the host is called in Pulsix. |
| **Address** | The IP address or host name Pulsix connects to. |
| **Zone** | Which workers handle the host. Type to find one; typing a name that does not exist offers *Create "name"*, which opens the zone dialog with it, and the new zone is then chosen. |
| **Kind** | Two buttons, **Server** (the default) or **Client**. See [Servers and clients](#servers-and-clients). |
| **Jump host** | How the host reaches its jump host: **Inherited**, **Direct, no jump host**, or a specific jump host. See below. |
| **Tags** | `key=value` tags that you set yourself, each added with Enter or a comma; one still being typed is saved too. Tags that come from facts are updated automatically and are not edited here. |
| **Managed**, **Monitored** | Two switches, each with a one-line explanation. |

*Create host* (*Save host* when editing) saves the host, its jump host setting and its
tags together: either all of it is created or none of it. A refusal shows in the dialog,
which stays open.

**Add zone** at the top of the list opens the zone dialog on its own: a name and a slug,
which is filled in from the name; *Create zone* adds it. A refusal shows in the dialog.

SSH user and credential are not part of this dialog. Set them in the host's *SSH
access* dialog once the host exists (see [SSH access and jump hosts](#ssh-access-and-jump-hosts)).

### Choosing a jump host

- **Inherited** is the default. The dialog shows what it currently resolves to. The
  chain is the host's own setting, then its inventory group, then the zone's default,
  then none. While you add a host, or after you change its zone in the dialog, the
  dialog shows the zone's default and notes that an inventory group can override it.
- **Direct, no jump host** connects straight to the host, whatever a group or zone
  would otherwise say.
- **A specific jump host** from your organization's list. Typing a name that is not in
  the list offers *Create "name"*, which adds the jump host without leaving the dialog; it
  needs permission to manage credentials.

Changing the jump host needs permission to change the inventory. Without it, the
dialog does not show the field.

## Editing a host

*Edit* — in the host page's ⋯ menu or in a row's ⋯ menu — opens the same dialog,
filled in with the host's current values. Change what you need and save. The
**Managed** and **Monitored** switches live here: the host page itself shows the
capabilities but does not switch them.

Changing the **zone** moves the host's future runs to the workers of the new zone;
the dialog says so when you change it.

If someone else changed the host while the dialog was open, saving tells you so and
offers to reload the host, so no one's change is overwritten without notice.

The **name** and the **address** of a [host from Terraform](#hosts-from-terraform) are
read-only, with *Comes from Terraform; detach it from Terraform to change it.*; the
other fields stay editable.

### Installing the agent

For a host you already added, use **Enrol agent** on the **Agent** card of its *Connection* tab; it shows while the
host has no agent. Run the one-line command it
shows as root on the machine. It downloads the agent from your own installation,
verifies the download, requests a certificate with the enrolment token and starts the
service; within seconds the agent reports and the card shows it. *Agents → Enrol
agent* does the same for a machine Pulsix does not know yet, and creates its host. See
[Agents](/pulsix/user/agents/) for the whole flow, the options and how to end an
agent again.

Monitoring a host without an agent — ping, TCP, HTTP, TLS expiry, DNS, SNMP, checked
from elsewhere rather than on the host — is planned and not built yet. Today a host is
measured only if it runs an agent.

### SSH access and jump hosts

A managed host's **Connection** tab summarises its SSH access: address, port, login
user, credential (an SSH key or password stored under
[*Credentials*](/pulsix/user/credentials-and-jump-hosts/)) and the **route** Pulsix
takes to reach it, as a chain such as *worker (zone) → jump host → host*, with where
the route comes from (for example *zone default*). Change any of it with **Edit…** there,
or with *SSH access…* in the host's ⋯ menu; both open the same **SSH access** dialog:

- **Address**, **user**, **port** and **credential**. Typing a credential name that does
  not exist offers *Create "name"*, with permission to manage credentials. The address of a
  [host from Terraform](#hosts-from-terraform) is read-only here too.
- **Jump host** as three cards: **Inherit** (from the host's inventory group, then the
  zone default; the card shows what that resolves to now), **Direct** (the worker
  connects to the host itself) or **Specific** (always through the jump host you pick
  below it). A **Route preview** shows the chain that would apply with what you have
  chosen.
- **Install this key on the host**, folded away until you open it: the credential's
  public key with a copy button, and tabs for an `authorized_keys` line, a cloud-init
  snippet and a Terraform snippet, each with its own copy button.
- **Test connection** checks the saved values from the worker. While you have changed
  something it reads **Save and test**: a connection test always uses the settings that
  are saved, so it saves your changes first and then starts the test. The result shows
  in the dialog, with a link to its run.

*Save* stays off until something changed. Closing the dialog with unsaved changes —
*Cancel*, Escape, the × or a click outside — asks *Discard changes?*: *Cancel* keeps the
dialog and your edits, *Discard* closes it. The host dialog does not ask.

Testing the connection and pinning the host's SSH key on first use run from the
Connection tab (*Run connection test*, or *Start connection test* in the ⋯ menu): a connection test is a real job — it checks reachability, captures the
host key, logs in and verifies passwordless sudo and Python presence, and records the
outcome in the host's test history. You can only pin a key a test actually observed.
Every job that connects to a pinned host checks its key strictly, through jump hosts
too; if the host presents a different key, the job fails for that host instead of
connecting. Once a connection test reports the change, runs, commands, bootstrap and
key rotation for the host are refused until you pin the new key and a new connection
test confirms it.

A key pinned with an earlier Pulsix version is stored as a fingerprint only. Jobs for
such a host fail with a message asking for a connection test; the next test that sees
the pinned key completes the pin automatically (the daily test does so within a day). Pulsix also runs one connection test per managed host automatically every day
(staggered through the day, not all at once), so the test history on the Connection
tab stays current without you having to trigger it yourself — and again right after
a key rotation finishes.

The one-time **bootstrap** (*Bootstrap…* in the ⋯ menu) installs that login on a
brand-new host: it needs the login user and the one-time login you use exactly once,
*Password* or *Private key*, and *Bootstrap host* starts it and opens its run. It replaces
nothing — it creates the credential's account, installs its public key and grants
passwordless sudo. The one-time login is sealed into the job and used once; it is
never stored, logged or shown anywhere.

## Host page

A host's page starts with a **header card**: the host itself, its facts, its tags and a
summary strip, with the **tabs** along its lower edge. The open tab's content sits in a
card below it.

### The header

- The host's name, one overall state (**OK**, a number of warnings, a number of critical
  states, or **Monitoring off**), *Client* or *Off* for a client, and a label for each
  capability that is on. While the state is not known yet, no state is shown. For a client
  that is off, a line below says when it was last seen and its last state.
- The host's key facts: *Address* (with a button to copy it), *Zone*, *System*, *Route*
  (*via* a jump host, shown only when there is one) and *Agent* (online or not, and its
  version). A fact Pulsix does not know is left out.
- The host's **tags**, edited in place: type `key=value` and press Enter or a comma to
  add one (a paste with several adds them all), the × on a tag or Backspace in the
  empty field removes one. Only the tags you set yourself are changed. Tags that come
  from facts carry a lock (*From the host's facts*) and keep following the facts; a tag of
  yours that is the same as one from the facts shows once, locked, and can be removed
  again once the fact changes. A malformed tag is refused right there. A tag that the
  server refuses stays in the field, with the reason under it, so you can correct it.
  Without the right to change hosts the tags are
  read only.
- **Run command** (offered on managed hosts to roles that may run commands) and
  **Run template…**, and a **⋯** menu with *Edit…*, *SSH access…*, *Start connection
  test*, *Bootstrap…*, *Detach from Terraform…* (on a host from Terraform) and *Delete…*. Entries your role may not use are hidden.
- The **summary strip**: *State*, *Seen* (how long since the host was last seen), *Open
  alerts* (with how many are critical; *Monitoring is off* while it is), which opens the
  *Alerts* tab, and *Agent* with the last connection test, which opens the *Connection*
  tab.

Whether a host is managed or monitored is switched in *Edit…*, not in the header.

### The tabs

The open tab is part of the page's address, so a link or a reload brings you back to
the same tab; the arrow keys move between tabs. *Checks* shows how many checks the host
has and *Alerts* how many alerts are open, coloured by the worst. On a phone the tab bar
scrolls sideways. Each tab is one column and grows with its content.

1. **Overview** — the host at a glance: the key readings (CPU, memory, disks, load,
   each with the last 24 hours as a small line), the open alerts, the checks by state with
   *All n* to the Checks tab, a short connection summary with *Change…* to the SSH access
   dialog, the latest three runs with *All runs*, and the status pages the host is on.
2. **Checks** — a table with one row per check: *Check* (its key, its kind and where it
   comes from: the organization, a monitoring group or this host), *Interval*, *Status* and
   *Key value*, failing checks first. The arrow at the start of a row opens a panel below
   it, and Escape closes it again; the first failing check opens by itself. The panel has
   a line per reading with its state and value, and *Ignore* or *Watch*, *Graph* (for
   numbers) and *Forget* (when the item is stale), with *Rules* and *Why ignored* to
   unfold. On a phone the table shows only *Check* and *Status*; the rest is in the panel.
   Below come the rules on items the host no longer reports and the monitoring groups the
   host is in. See [Monitoring and checks](/pulsix/user/monitoring/) and
   [Rules and states](/pulsix/user/rules-and-states/).
3. **Alerts** — the alerts open for this host, with *Full history, including closed
   alerts*. Each shows its check and reason, its peak and current severity and whether
   it is acknowledged, with *Acknowledge* and *Snooze* (or their reverse) if your role
   may handle alerts, and *Show timeline*, which unfolds the alert's timeline below it.
   *Who is notified?* unfolds the alert routes that cover the host. See [Alerting](/pulsix/user/alerting/).
   With nothing open, the tab says the host is healthy.
4. **Runs** — the runs that targeted this host, with a status and a kind filter and a
   *Columns* menu, and a link to all of them. See [Runs for a host](#runs-for-a-host).
5. **Inventory & facts** — the inventory groups the host is in, and for each whether its
   values for this host are complete (*complete* or how many are still to fill in); then
   what the agent reports about the host. With the
   right to change the inventory you can manage the memberships here: **Add to group…**
   picks a group the host is not yet in and shows that group's form for this host, **Edit
   values…** changes the host's values in a group, and **Remove from group…** takes it out
   after asking (not a membership marked *Terraform*, which follows the state; see
   [Hosts from Terraform](/pulsix/user/terraform/hosts/#terraform-groups-become-inventory-groups)); the values for that group are deleted, and a refusal shows in the
   question. Groups the host is in only through a subgroup are listed below, greyed
   out with *via <subgroup>*; change those on the subgroup. See [Assigning
   hosts](/pulsix/user/inventory-and-variables/#assigning-hosts).
6. **Connection** — one card with four parts: **SSH access** (see [SSH access and jump
   hosts](#ssh-access-and-jump-hosts)), the **connection test** with its result per step,
   the observed host key and *Pin host key*, the **Agent** (whether an agent reports, since
   when, its version and certificate, and how many readings it had to drop — see [When a
   host goes quiet](/pulsix/user/monitoring/#when-a-host-goes-quiet) — with *Enrol agent*
   when there is none) and **Key snippets**, whose *Show key snippets…* opens the SSH
   access dialog with the snippets unfolded.

### When a capability is off

A switched-off capability does not leave empty or misleading sections behind.

- **Monitoring is off.** The Overview, Checks and Alerts tabs show one notice instead, *Monitoring
  is off — no checks are measured and no alerts raised*, with an **Enable** button if
  your role may change it. If alerts were still open when monitoring was switched
  off, the notice says how many, and links to them. The header shows *Monitoring off*
  and no counts, and the summary strip's *Open alerts* says *Monitoring is off*.
- **Management is off.** The SSH part of the Connection tab shows *Management is off*
  (Pulsix does not connect to this host over SSH), with an **Enable** button. The
  **Agent** card stays, because the agent belongs to monitoring.

Turning a capability off does not delete anything; turn it on again and the sections
come back.

### Runs for a host

The **Runs** tab lists the runs whose targets included this host, filtered by status
and kind if you like; a row opens the run. *All runs for
this host* opens the runs page filtered to the host, shown as a chip, *Host: name*,
which you can remove. The other run filters still work with it. See
[Playbooks and jobs](/pulsix/user/playbooks-and-jobs/).

## Running a template on one host

*Run template…* — in the host page's header or in a row's ⋯ menu — lists the
organization's job templates. Pick one and *Run* starts it with this host as the
only target; the run page opens. The host must be among the template's own
targets: a template whose scope or limit does not include the host is refused with
a message saying so, and nothing runs. The template's other settings, its extra
variables included, apply as usual.

## Edits made at the same time

The host dialog, the tags in the header and the SSH access dialog all change
the same host. If someone else changed the host after you opened it, saving does
not overwrite their change: Pulsix says the host changed and offers *Reload*, after
which you make your change again on the current state.

## Tags

Tags are `key=value` pairs. Some are set by you (`role=db`, `env=prod`); others come
from facts (`os=debian`, `arch=arm64`) and are updated automatically. Tags drive
filters, the fleet overview and [monitoring groups](/pulsix/user/monitoring/#monitoring-groups).
Tag keys may not start with `host.`, which is kept for [host
properties in selectors](/pulsix/reference/selector-syntax/).

## Removing a host

*Delete…* — in the host page's ⋯ menu or a row's ⋯ menu — asks *Delete host name?
This cannot be undone.* If the deletion is refused, the reason shows in that question,
which stays open. Otherwise it removes the host with its agent (whose certificate is no longer accepted), its group
memberships, its alerts — open and closed — and its maintenance windows; from the host's
page you are taken back to the list. The activity feed keeps the record that it happened.

Deleting a host from Terraform does not change the state: while the state still lists the
host, the workspace's *Hosts* tab offers it for monitoring again.
