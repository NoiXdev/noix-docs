---
title: Hosts from Terraform
description: Monitor and manage the hosts a Terraform workspace's state describes, and know what Pulsix does when the state changes or drops them.
---

A host that your Terraform code creates can become a Pulsix host without anyone typing its address. Your code describes it with an `ansible_host` resource (see [Workspace as inventory](/pulsix/user/terraform/inventory/#the-ansible_host-and-ansible_group-resources)). The workspace's Hosts tab lists those hosts, and you choose which of them Pulsix monitors. From then on each such host follows the state: its address and groups are kept current, its monitoring stops when the code removes it, and after a window the host is deleted.

Nothing becomes a Pulsix host by itself: a host of the state stays a row of the Hosts tab until someone presses "Monitor".

## The Hosts tab

Every workspace has a "Hosts" tab, before "Settings", and everybody who can read the workspace sees it. It lists the hosts that the state named when it was last read, sorted by name and then by resource address, and then the hosts of this workspace that the state no longer lists. Above the table a line gives the count, the state's serial and the age of the listing, for example "6 hosts · state serial 42 · read 3 hours ago".

| Column | What it shows |
|---|---|
| Name | The host's name, and its resource address in the state below it (for example `ansible_host.web[0]`). A host that Pulsix monitors links to its host page. |
| Address | The host's `ansible_host` variable, or its name where it has none. |
| Groups | The groups the state gives the host, its direct groups only. |
| Status | See below. |

Pulsix lists the name, the address, the groups and the resource address of each `ansible_host`, never its variables.

**When the list changes.** A plan that finishes reads the state after its refresh, and every apply reads it after it ran, whether it succeeded, failed or was stopped, because a failed apply may already have destroyed servers. A plan that fails lists nothing and keeps the previous listing. Before the first plan the tab says "No listing yet: plan the workspace". A state that declares no host reads "The state lists no hosts".

**A report that is older than the stored one** (a lower state serial of the same state) changes nothing, so a late report never marks hosts removed. If the state key is switched to another state, the first listing of the new state is taken as it is, but nothing is deleted in that round; see [When a host leaves the state](#when-a-host-leaves-the-state).

### The status of a row

- **Not monitored**: the state lists the host and Pulsix has no host for it yet. You can pick it and monitor it.
- **Monitored**: Pulsix monitors the host. **Monitoring off** when someone switched its monitoring off.
- **Managed**: the host is managed. **Monitoring off** shows next to it when its monitoring is switched off.
- **Removed**, with "Removed since" and a date: the state no longer lists the host, so Pulsix does not monitor it any more, and it waits for its deletion. A row whose host the state no longer lists says "No longer in the state".
- A reason why the host **cannot be monitored**:
  - "cannot be monitored: its name is not a valid host name". A Pulsix host name has lower-case letters, digits, dots and hyphens; a state also allows upper-case letters, `_` and `:`. Pulsix does not convert a name: change it in your code.
  - "cannot be monitored: a host of this name already exists; rename or delete that host". Host names are unique in an organization. Only people who can see hosts are told this reason.
  - "cannot be monitored: the state lists its resource address twice". Pulsix never matches such a resource address to a host.
  - "cannot be monitored: the state marks its name, address or groups as sensitive". The values the state marks sensitive show as "(sensitive)" and are never stored or shown.
  - "cannot be monitored: its address is not a valid address", "cannot be monitored: another host in the state has the same name" and "cannot be monitored: its variables cannot be read".

### Why a listing is missing

When the last plan or apply could not list the hosts, the tab keeps the previous listing and says why:

| Message | Meaning |
|---|---|
| "The last plan or apply found no state at the state key, so it listed no hosts." | Nothing is stored at the key yet, or the key is mistyped. A missing state never counts as a state without hosts. |
| "The state is encrypted, so its hosts cannot be listed." | See [Encrypted states](/pulsix/user/terraform/inventory/#encrypted-states). |
| "The state could not be read, so its hosts are not listed." | The state is not a state Pulsix can read. |
| "The state lists more than 5,000 hosts, or more than 2 MiB of them, so they are not listed." | The listing has a size limit. |
| "The last run ended before it read the state." | The run stopped before it reached the state. |
| "The worker that ran the last plan does not report hosts; update it." | The worker's version is older than this feature. See [Workers](/pulsix/user/terraform/workers/). |
| "The hosts could not be brought up to date with the last listing. The next plan or apply tries again." | The listing was stored, but the update of the hosts failed. The run itself is not affected. |

While a listing is missing, nothing changes on the hosts: Pulsix only acts on a listing it could read.

## Monitoring a host

Tick the hosts you want in the Hosts tab and press "Monitor" ("Monitor 3" with three picked). Only rows that can be monitored can be picked. Pulsix creates one host for each, in the workspace's zone, as a server that is **monitored and not managed**, with the name and the address from the state. "3 hosts monitored" confirms it. Hosts it could not create are listed by resource address with their reasons, for example "ansible_host.web[0]: cannot be monitored: a host of this name already exists; rename or delete that host", and the others still go through.

A monitored host gets its readings from an agent like any other host: enrol the agent on the machine from the host's Connection tab, or with your provisioning; see [Installing the agent](/pulsix/user/hosts/#installing-the-agent).

## Managing a host

A host from Terraform can also be managed. "Manage" on a monitored row of the Hosts tab makes it managed ("… is managed now"), as does the host's Managed switch or *Switch management on* in the host list. Pulsix then connects to it over SSH, it joins the Pulsix inventory and job templates that use the Pulsix inventory play on it, and its host key is pinned like that of any managed host. Give it its SSH access on the host page.

### Terraform groups become inventory groups

For a managed host, Pulsix keeps the host's inventory group memberships in line with the groups the state gives it:

- The host joins the inventory group of each of its state groups. A group that does not exist yet is created as a top-level group with the description "Created from Terraform workspace" and the workspace's name. You may move such a group under another one; Pulsix keeps it there.
- Only the host's direct groups are followed. The children of an `ansible_group` are not turned into subgroups.
- A state group whose name is not a valid inventory group name (lower-case letters, digits and `_`, not starting with a digit, and not `all`, `ungrouped` or `_meta`) is skipped. The host page lists it under "Not mirrored": "These Terraform groups have no valid inventory group name, so the host does not join them."
- When a group leaves the host's state groups, the host leaves that inventory group. Pulsix never deletes a group.
- A membership that someone added by hand is never touched. If the host is already in a group by hand, Pulsix adds nothing for that group.
- Memberships from Terraform are marked "Terraform" on the host's Inventory & facts tab and in the group's Members tab. They cannot be removed by hand: their removal is shown disabled, with "Comes from Terraform; detach the host from Terraform to remove it." Their values for the group can be edited, and they go with the membership when the state drops the group.
- An inventory group that holds memberships from Terraform cannot be deleted: "this group has 2 hosts from Terraform; detach them from Terraform or delete them first".
- A host that is not managed has no memberships, because only managed hosts can join a group. "Manage" adds the memberships at once. Switching management off leaves them as they are.

## What the state keeps current

On every listing, for each host the workspace monitors:

- **The address and the groups** follow the state.
- **The name** follows the state when the new name is a valid host name and no other host has it. Otherwise the host keeps its old name, and its page says "Terraform names this host …, which is taken or not a valid host name" with "The host keeps its name until the new one is free and valid."
- **A moved resource.** When a host's resource address leaves the state and a new resource address with the host's name appears (a `moved` block, a renamed resource or key), the host follows it instead of being removed.
- **A host the state marks sensitive** is left exactly as it is: neither updated nor marked removed.
- **A host listed again** before its deletion is back: its removal is lifted and it is monitored again.

**On the host's page and in the host dialog, the name and the address are read-only**, with "Comes from Terraform; detach it from Terraform to change it." In the SSH access dialog the address is read-only too. Both stay so until the host is detached. Everything else stays yours to change: the kind, the tags, monitoring, management, the zone and the SSH access. Pulsix never writes a host's tags.

## When a host leaves the state

When a listing no longer names a monitored host, Pulsix marks the host removed:

- Its monitoring stops at once, whatever its Monitored switch says. The host list's Monitored column reads "Removed from Terraform", the list's *Monitored* filter leaves it out, and the switch is disabled with "The state no longer lists this host, so it is not monitored until the state lists it again or it is detached from Terraform."
- Its open alerts close with the reason "removed from Terraform", and none opens for it again. For a node of a virtualization cluster this includes the alert its peers raise when it goes offline. See [When an alert closes](/pulsix/user/alerting/#when-an-alert-closes).
- It is out of every run, even if it is managed: templates leave it out of their hosts, and commands, connection tests and other jobs on the host are refused ("was removed from Terraform"). The daily connection test skips it. Its *Run command*, *Run template…*, *Start connection test* and *Bootstrap…* entries are disabled, with "The state no longer lists this host, so no run or connection test reaches it until the state lists it again or it is detached from Terraform.", and the *Run command* dialog shows it disabled, marked "Removed from Terraform".
- Its page shows "Removed from Terraform since …" with the date it will be deleted, and "The state no longer lists this host, so Pulsix does not monitor it. Detach it from Terraform to keep it."

### The deletion window

After a window the host is deleted like a host deleted by hand, with its agent, its memberships and its alerts. The window is set per workspace on the Settings tab's **Hosts** card ("How long a host that the state no longer lists is kept before it is deleted."), under "Delete removed hosts after (days)": a whole number of days from 0 to 365, 7 for a new workspace.

- **0** deletes a removed host within about a minute.
- A lower value takes effect within about a minute too, for hosts that are already marked removed.
- **When the state key switches to another state**, the hosts the new state does not list are kept for at least a day, even at 0, so a wrong key does not delete hosts at once.
- Only admins change the window ("Only admins can change how long removed hosts are kept"). Saving it does not affect a plan that waits for an apply.

### Who is told

The personal notification "Hosts removed from Terraform" ("Hosts a Terraform state no longer lists: when they stop being monitored, and when they are deleted after the workspace's window.") goes to the members who can see hosts. It is on in the app by default and off for e-mail and push. It comes once per listing that marks hosts removed, "Hosts removed from Terraform: web-1, web-2", and once when hosts are deleted after their window, "Hosts deleted after their removal from Terraform: web-1, web-2". It names up to 20 hosts and counts the rest ("and 3 more"). See [Notifications](/pulsix/user/notifications/#hosts-removed-from-terraform).

## While an apply runs

When an apply starts whose plan deletes or replaces any resource, Pulsix pauses the monitoring of **every** host of the workspace that comes from Terraform. It goes by the workspace, not by address, because a replaced server often keeps its `ansible_host` and only gets a new address.

- The host's page says "Monitoring paused while Terraform applies" and "It resumes when the apply ends, at the latest …".
- Its alerts are muted with the reason "Terraform apply". This mute works like a maintenance window: no message goes out while it lasts, and an escalation step that was due waits until it ends; see [What stops a chain, and what only pauses it](/pulsix/user/notifications/#what-stops-a-chain-and-what-only-pauses-it).
- The pause ends when the apply's result is recorded, whether the apply succeeded, failed, was stopped or was cancelled while queued. If no result arrives, it ends by itself: 24 hours after the apply was queued, or the apply timeout plus a margin after a worker took it.

The pause is no maintenance window: it is not listed under Maintenance windows and it does not hold runs. A plan that only creates and updates resources pauses nothing.

## Server replaced

If Terraform replaces the server of a managed host whose host key is pinned, or changes its address, the host keeps its pin. Its page says "Server replaced by Terraform: check its host key and unpin it" and "Runs against it stay blocked by the pinned key until then. Unpin it, run a connection test and pin the key it sees." Runs against the host fail on the old key until you do, as with any host whose key changed; see [SSH access and jump hosts](/pulsix/user/hosts/#ssh-access-and-jump-hosts).

## Detach from Terraform

"Detach from Terraform…", in the host's ⋯ menu on its page or in the host list, makes the host a manual host. The dialog says: "… becomes a manual host. It keeps its host key pin, its group memberships, which become manual ones, and its history. Terraform then no longer changes its name, address and groups, and Pulsix no longer deletes it when the state drops it."

Afterwards the host's name and address can be changed again, and its memberships can be removed. Detaching a host that the state no longer lists keeps it for good, and its monitoring follows its switch again. Detaching needs the right to change hosts.

The workspace does not pick the host up again: its row in the Hosts tab reads "cannot be monitored: a host of this name already exists; rename or delete that host" while the state still lists it.

## The host list and the host page

- A host from Terraform carries a "Terraform" badge in the host list and in its page's header. Its title names the workspace and the resource address, for example "From Terraform workspace prod, ansible_host.web[0]". On the host page the workspace links to its Hosts tab.
- The host list's "Filter by source" chooses "All sources", "Manual" or "Terraform".
- The callouts under the host's title on its page show the removal, the pause during an apply, a replaced server, a name it could not take and the groups it does not join.

The workspace's name and the resource address are shown only to people who can read workspaces; everyone else sees the badge alone.

## Selecting hosts from Terraform

A monitoring group's selector can name the host's origin and its state groups: `host.source = terraform` selects every host from Terraform, and `host.tf_group = web` those whose state gives them the group `web`. See [Tag selector syntax](/pulsix/reference/selector-syntax/).

## Who may do what

| Action | Who |
|---|---|
| See the Hosts tab | Everyone who can read the workspace. Whether a row is monitored, the hosts no longer listed and the reason "a host of this name already exists" need the right to see hosts too; without it the tab says "You cannot read hosts, so whether these hosts are monitored is not shown." |
| Monitor | Members who can read the workspace and change hosts |
| Manage (also the Managed switch) | Members who can change hosts; Manage in the Hosts tab also needs read access to the workspace |
| Detach from Terraform | Members who can change hosts |
| Change the deletion window | Admins |
| The "Hosts removed from Terraform" notice | Members who can see hosts |

## Deleting a workspace with hosts

A workspace that has hosts from Terraform that are not marked removed cannot be deleted, whether or not their monitoring is on: "This workspace has 2 hosts from Terraform. Detach them from Terraform or delete them first.", with "Show the hosts". Hosts that are already marked removed and wait for their window are deleted together with the workspace.

## What it does not do

- Workspace-inventory runs do not pin host keys, also not those of hosts Pulsix monitors; see [Host keys](/pulsix/user/terraform/inventory/#host-keys).
- A job template that reads a workspace and one that uses the Pulsix inventory cannot be follow-ups of each other.
- Removed hosts are told in personal notifications only, not in notification channels.
- A name the state gives is never converted to a valid host name.
