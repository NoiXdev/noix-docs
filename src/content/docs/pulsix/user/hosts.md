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
on it and when it was last seen. Filter the list by name, by zone, with the chips
(*Managed*, *Monitored*, *With active runs*) or with a tag selector such as
`role = db`. Click a column name to sort, choose the columns with *Columns* and the
page size in the footer; see [Working with lists](/pulsix/user/working-with-lists/#search-and-filters).
The search and filters stay in the address, so Back and reload keep them.

- **The host's name is a link** to its page; the row highlights when you hover it or move
  to it with the keyboard, and Cmd-click or middle-click on the name opens the host in a
  new tab. Right-click anywhere on the row for the same menu as the ⋯ button, plus
  *Open in new tab* and *Copy link*.
- **Active runs** shows, for example, **2 running** for a host with unfinished runs (queued,
  running or being cancelled). It is a link to the runs list filtered to that host's
  live runs; the row menu has *View active runs (2)* for the same.
- **Capabilities are shown as read-only labels** — "Managed" or "not managed",
  "Monitored" or "not monitored" — never as switches, so clicking a row can never
  change anything by accident.
- **The ⋯ menu** at the end of a row offers *Open*, *Edit*, *Run command*, *Run
  template…*, *Switch monitoring on/off*, *Switch management on/off* and *Delete…*,
  which asks for confirmation (and *View active runs* when the host has some). Opening the menu does not open the host. *Run command*
  opens the *Run command* dialog, which runs one shell command, with this host
  already selected. *Run template…* starts a job template on this host only (see
  [Running a template on one host](#running-a-template-on-one-host)). Both are
  offered only on managed hosts, and entries your role may not use are hidden.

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
| **Zone** | Which workers handle the host. You can create a zone from here. |
| **Kind** | **Server** (the default) or **Client**. See [Servers and clients](#servers-and-clients). |
| **Jump host** | How the host reaches its jump host: **Inherited**, **Direct, no jump host**, or a specific jump host. See below. |
| **Tags** | `key=value` tags that you set yourself. Tags that come from facts are updated automatically and are not edited here. |
| **Managed**, **Monitored** | Two switches, each with a one-line explanation. |

The host, its jump host setting and its tags are saved together: either all of it is
created or none of it.

SSH user and credential are not part of this dialog. Set them in the host's *SSH
access* dialog once the host exists (see [SSH access and jump hosts](#ssh-access-and-jump-hosts)).

### Choosing a jump host

- **Inherited** is the default. The dialog shows what it currently resolves to. The
  chain is the host's own setting, then its inventory group, then the zone's default,
  then none. While you add a host, or after you change its zone in the dialog, the
  dialog shows the zone's default and notes that an inventory group can override it.
- **Direct, no jump host** connects straight to the host, whatever a group or zone
  would otherwise say.
- **A specific jump host** from your organization's list. *Create jump host…* in the
  list adds one without leaving the dialog; it needs permission to manage
  credentials.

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
takes to reach it, as a chain such as *worker (zone) → jump host → host*. Change
any of it with **Edit…** there, or with *SSH access…* in the host's ⋯ menu; both
open the same **SSH access** dialog:

- **Address**, **port**, **user** and **credential**.
- **Jump host**: *inherit* (from the host's inventory group, then the zone default;
  the dialog shows what that resolves to now), *direct* (no jump host) or a
  *specific* jump host. Below it, a live **route** shows the chain that would apply
  with what you have chosen.
- **Key snippets** for an SSH-key credential — `authorized_keys`, cloud-init and
  Terraform — folded away until you open them, so you have what you need to authorize
  the connection right at hand.
- **Save and test**: a connection test always uses the settings that are saved, so the
  dialog saves your changes first and then starts the test.

Testing the connection and pinning the host's SSH key on first use run from the
Connection tab (or *Start connection test* in the ⋯ menu): a connection test is a real job — it checks reachability, captures the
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

The one-time **bootstrap** installs that login on a brand-new host: it needs the
operator login you use exactly once (a password or a private key) and replaces
nothing — it creates the credential's account, installs its public key and grants
passwordless sudo. The one-time login is sealed into the job and used once; it is
never stored, logged or shown anywhere.

## Host page

A host's page has a **header** and, below it, **tabs**.

### The header

- The host's status dot and name, one overall state (**OK**, a number of warnings or
  critical states, or **Monitoring off**), and a label for each capability that is on.
  While the state is not known yet, no state is shown.
- The host's key facts: address (with a button to copy it), zone, operating system,
  the route Pulsix uses to reach it (*via* a jump host, or direct) and the agent's
  version.
- The host's **tags**, which you can add and remove here. Only the tags you set
  yourself are changed; tags that come from facts keep following the facts.
- **Run command** (offered on managed hosts to roles that may run commands) and
  **Run template…**, and a **⋯** menu with *Edit…*, *SSH access…*, *Start connection
  test*, *Bootstrap…* and *Delete…*. Entries your role may not use are hidden.

Whether a host is managed or monitored is switched in *Edit…*, not in the header.

### The tabs

The open tab is part of the page's address, so a link or a reload brings you back to
the same tab. Nothing is cut off: every tab grows with its content.

1. **Overview** — the host at a glance: key readings, open alerts, the latest runs,
   a short connection summary and the checks by state.
2. **Checks** — one row per check with its status and key value; open a row to see its
   readings. Each reading offers *Ignore*, *Rules* and *Graph*. Rules in effect,
   including rules for items the host no longer reports, are listed below. See
   [Monitoring and checks](/pulsix/user/monitoring/) and
   [Rules and states](/pulsix/user/rules-and-states/).
3. **Alerts** — the alerts open for this host, each with an expandable timeline, a link
   to the host's alert history, and the alert routes that cover it. If your role may
   acknowledge alerts, you can acknowledge and snooze an alert right here. See
   [Alerting](/pulsix/user/alerting/). The number of open alerts is shown on the tab.
4. **Runs** — the most recent runs that targeted this host, with a link to all of
   them. See [Runs for a host](#runs-for-a-host).
5. **Inventory & facts** — the inventory groups the host is in, and for each whether its
   values for this host are complete; then what the agent reports about the host. With the
   right to change the inventory you can manage the memberships here: **Add to group…**
   picks a group the host is not yet in and shows that group's form for this host, **Edit
   values…** changes the host's values in a group, and **Remove from group…** takes it out
   after asking. Groups the host is in only through a subgroup are listed below, greyed
   out with *via <subgroup>*; change those on the subgroup. See [Assigning
   hosts](/pulsix/user/inventory-and-variables/#assigning-hosts).
6. **Connection** — the SSH summary, the **connection test** and the **Agent** card
   (whether an agent reports, since when, its version and certificate, and how many
   readings it had to drop — see [When a host goes
   quiet](/pulsix/user/monitoring/#when-a-host-goes-quiet)).

### When a capability is off

A switched-off capability does not leave empty or misleading sections behind.

- **Monitoring is off.** The Checks and Alerts tabs show one card instead, *Monitoring
  is off — no checks are measured and no alerts raised*, with an **Enable** button if
  your role may change it. If alerts were still open when monitoring was switched
  off, the card says how many, and links to them. The header shows *Monitoring off*
  and no counts.
- **Management is off.** The SSH part of the Connection tab shows *Management is off*
  (Pulsix does not connect to this host over SSH), with an **Enable** button. The
  **Agent** card stays, because the agent belongs to monitoring.

Turning a capability off does not delete anything; turn it on again and the sections
come back.

### Runs for a host

The **Runs** tab lists the runs whose targets included this host; a row opens the
run. *All runs for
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

The host dialog, the tag editor in the header and the SSH access dialog all change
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

*Delete…* — in the host page's ⋯ menu or a row's ⋯ menu — asks for confirmation, then
removes the host with its agent (whose certificate is no longer accepted), its group
memberships, its alerts — open and closed — and its maintenance windows. It cannot be
undone. The activity feed keeps the record that it happened.
