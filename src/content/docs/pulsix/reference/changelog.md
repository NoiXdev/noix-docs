---
title: Changelog
description: Release notes for Pulsix.
sidebar:
  order: 6
---

## Unreleased

New and changed:

- The host page is rebuilt as a sidebar with sections, and nothing on it is cut off any
  more. A host with monitoring off shows one *Monitoring is off* card instead of
  monitoring data; one with management off shows *Management is off* in place of the
  connection and inventory sections. See [Hosts](/pulsix/user/hosts/).
- In the host list the whole row opens the host, and the ⋯ menu now works: open, edit,
  run a command, switch monitoring or management, delete.
- Hosts can be edited after they are created, in the same dialog used to add them, which
  now also sets the jump host and tags.
- Yes/no settings throughout the interface are switches instead of checkboxes.
- *Runs* can be filtered by host.
- First setup asks for a setup token, which the manager prints to its log and
  `setup-token` shows again; see [First setup](/pulsix/admin/installation/first-setup/).

Security fixes:

- Worker and agent enrollment tokens can only be created from a signed-in browser
  session; API tokens are refused. Listing and withdrawing them still works with an
  API token.
- The *Add worker* compose snippet no longer contains the token. The dialog shows a
  separate start command that sets it, so the file can be saved or committed.
- Every new backup carries an authenticity check. Backups without a valid one, among
  them every backup made before this update, are labelled *Unverified* in the list:
  they can still be downloaded, restored and deleted, but automatic retention never
  deletes them, so old scheduled backups stay until you delete them by hand. Retention
  also never deletes the backup a run has just written, and symbolic links or special
  files in the backup folder are no longer listed or restorable.
- Restore checks again right before it replaces the database that no manager is
  running. A restore ends every browser session and brings back everything else that
  grants access as the backup had it, enrollment tokens included; see
  [Backups and restore](/pulsix/admin/backups/#restore-a-backup).
- Reported data is bounded: at most 128 facts and 4096 distinct items per host, and a
  rule may use at most 16 distinct time windows.
- The instance-metadata ranges of Akamai/Linode and Scaleway are refused for
  notification webhooks like those of the other cloud providers.

Restore, upgrades and backups:

- After a restore, workers and agents reconnect on their own: the manager accepts a
  certificate the installation issued between the backup and the restore. Enroll again
  only a worker or agent enrolled after the backup, one whose certificate was issued
  before the backup and has expired since, and, after restoring a backup taken before
  this release, an agent that renewed its certificate after the backup. See
  [Backups and restore](/pulsix/admin/backups/#restore-a-backup).
- Upgrade steps are documented: back up, set the new version, pull, restart, then
  update workers and agents. Pulsix refuses to start against a database from a newer
  version; going back means restoring a backup taken before the upgrade. See
  [Operations](/pulsix/admin/operations/#upgrades).
- The Workers page, the Agents page and the host's Agent card show **Update required**
  for a worker or agent older than the manager's previous minor version and **Newer
  than manager** for a newer one.
- A backup that makes no progress for 10 minutes is cancelled and recorded as failed
  ("stalled"). If a day's scheduled backup was only ever interrupted, the instance
  administrators get one e-mail the next day. Leftover partial files from an
  interrupted backup are removed at the start of the next backup. A backup folder must
  not be shared between Pulsix instances.

Shipped so far towards v0.2 (inventory groups, credentials, jump hosts, connection
testing, and playbook runs):

- Inventory groups with a variable schema builder: string, int, float, bool, enum,
  secret, list, repeater and nested sub-schema fields, each scoped to the group or
  asked per host.
- Assigning a host to a group opens a form generated from that group's schema,
  validated as you fill it in.
- Group values, host overrides, and a *Preview inventory* that shows exactly what a
  playbook run would receive, with secrets masked.
- Credentials & secrets: SSH keys (Pulsix-generated or imported) with the public key
  and ready-made install snippets, SSH passwords, Git deploy keys and tokens, with
  usage and expiry shown per credential.
- Rotating an SSH key credential without a visit to every host: Pulsix installs the
  new key through the old one, host by host, and only replaces the credential once
  every host succeeded.
- SSH jump hosts, chainable through each other, resolved host → inventory group →
  zone.
- A per-host SSH access card showing the resolved jump host route and the key to
  install.
- Connection testing with trust-on-first-use host key pinning, and an automatic
  daily re-test for every managed host.
- One-time bootstrap: install a host's managed-access credential using a login you
  provide once, never stored.
- Playbook repositories (with `requirements.yml` collections and roles) and an
  in-browser editor for one-off playbooks.
- Job templates, run with live progress, a colour-coded log, per-host results,
  retry-failed and cancel.
- Ad-hoc shell commands against a selection of hosts, without a template.
- A worker in its own container for the default zone, enrolled automatically after
  the first setup, and enrolling additional workers for other zones. A worker only
  takes jobs of the zone it was enrolled for.

- Schedules for job templates: a cron expression or a simple rhythm (every few
  minutes or hours, daily, weekly, monthly) in your own time zone, correct when the
  clocks change, with overlap and catch-up rules, per-schedule limit and variable
  overrides, pause, run now and a history of every decision.
- Incoming webhooks that start a job template run or sync a repository on push,
  with ready-made settings for GitHub, Gitea and GitLab, signature or token checks,
  replay protection, allowed sources, payload-to-variable mapping, rate limits, a
  test call and a delivery log.
- A Workers page: add a worker with a one-time token and a copy-ready snippet, see
  which workers are online and when their certificates expire, and revoke a worker
  at once. Its running jobs move to another worker of the same zone.
- Worker certificates now renew themselves before they expire.
- Values taken from a webhook payload are always plain text for your playbooks, and
  a limit taken from a payload may only name hosts and groups.
- Refused webhook calls no longer hold back valid deliveries from the same address,
  for example behind a shared proxy.
- The Docker Compose setup trusts its bundled proxy, and `PULSIX_TRUSTED_PROXIES` can
  be set in `.env` for a proxy of your own.
- Cancelling a run stops the playbook on the worker, together with everything it
  started there. It needs workers of this release: update the image of every worker
  you added from the Workers page after upgrading. Workers need a host kernel from
  late 2019 or newer; see [Requirements](/pulsix/admin/installation/requirements/#worker-host).
- *Retry failed* on a scheduled or webhook run says that it uses the template's own
  limit and variables.
- The Workers entry in the sidebar is shown only to owners and admins, who can open
  the page.

- Notification channels: e-mail through the instance's outgoing mail, and webhooks
  with your own headers, an optional body template and an optional signature, each
  with *Send test* and a delivery log. Messages are retried for about three hours
  and never contain run output, variables or secrets; the manager's own host, link-
  local and cloud metadata addresses are never contacted unless an administrator
  allows them.
- Schedule notifications: tell channels when a scheduled run fails, changes hosts,
  succeeds, or is skipped or missed — one message per run and channel, however many
  rules name the channel.
- A weekly digest of every schedule's runs, failures, skips and slowest runs.
- Maintenance windows for a host, an inventory group or the whole organization, once
  or on a recurring timetable. Schedules can skip their run during a window, or leave
  the hosts in maintenance out.
- A calendar of scheduled runs and maintenance windows on the Schedules page, by
  week, month or as a list.
- The runs list filters by what started a run and by schedule; the activity feed
  filters by schedules, webhook triggers, workers, channels and maintenance windows.
- Fixed: the schedules page said *Run now* applies a schedule's guards; it applies
  its overrides only.

- Rules: judge a metric in a form editor or as an expression, each with its own
  severity (*warn* or *crit*), an optional duration before a worsening value counts,
  and an optional clear value for hysteresis. States — *ok*, *warn*, *crit* and
  *unknown* — now show next to every reading on the host page.
- Rules bind to the organization, a monitoring group, a host or a single item
  (one mount, one service unit), with the narrowest binding winning; a host's
  effective-rules view names which rule decided each state and which rules it
  outranked, including a rule whose item the host no longer reports.
- A starter rule set per organization: disk at 85 % and 95 % with clear values,
  memory at 90 % and 97 % over a duration, processor at 90 % over a duration —
  deliberately nothing on the seeded `sshd` check.
- A Fleet overview listing every host worst state first, with counts per severity and
  filters by zone, monitoring group and tag.

- Items: every mount and service unit a check reports is now tracked on first sight,
  with the date it was first seen and, once it stops reporting, the date it was last
  seen. A host's Items card and an organization-wide Items tab list them.
- Decisions: ignore an item, or watch one an organization ignores, by exact name or
  by a pattern (`*` for any run of characters). An ignored item keeps producing
  readings and graphs but carries no state, is not counted in the fleet overview, and
  cannot turn a host red. A decision belongs to the organization or to one host, the
  host wins, an exact name beats a pattern, and every decision carries a note.
- Saving a pattern decision previews how many items it matches today, with a second
  confirmation above a couple of hundred. An organization-wide *watch* decision is
  refused, since watching is already the default and the decision would have no
  effect.

- Alerts: a check (or a whole host) that stays in *warn* or *crit* now opens a durable
  alert, visible on the new *Alerts* page and on the host page, with a full timeline of
  every severity change and every action taken on it. A check that runs *warn → crit →
  warn* is one alert that peaked at critical, not three.
- Acknowledge an alert with a note. A worsening severity voids the acknowledgement —
  the alert counts as unacknowledged again — while an improvement never does.
- Snooze an open alert until a time you choose, or until its severity next changes.
- Silence a host, an inventory group or the whole organization: a maintenance window
  whose reason is set to *Silence* instead of *Maintenance*, muting alerts without
  pausing scheduled runs.
- An alert closes *resolved* once its check is back to *ok*, or *stale* if the thing it
  watched stopped existing first — the check was removed, the item was ignored, or the
  host was removed. A flapping check keeps its alert open until it settles, so one
  unstable disk does not open a new alert every hour. A host that stops reporting
  altogether opens one alert for the host, not one per check.

- Alert routes: pick which notification channels hear about which alerts, by
  severity and by what happened to the alert, scoped to the whole organization, a
  monitoring group, or one host. Routes add up rather than override, so a host
  covered by several of them is heard by every one of their channels; a channel
  named more than once still only hears about a given alert once. Matching alerts
  are briefly collected and reach a channel as one message, not one per alert, and
  nothing is sent while an alert is muted — it is reported once the mute ends if it
  is still open. A host's own page lists every route that covers it.

Pulsix is in development. Planned milestones:

| Version | Contents |
|---|---|
| 0.1 | Organizations, users and roles, passkeys and authenticator apps, API tokens, hosts and tags, activity feed, API explorer, single-node installation |
| 0.2 | Inventory groups with variable schemas, repositories, job templates, playbook runs with live log, jump hosts, separate workers |
| 0.3 | Agent for Linux, Windows and macOS, enrolment, check engine, discovery, graphs, retention |
| 0.4 | Monitoring groups, alert rules, routing, channels, escalation, maintenance windows |
| 0.5 | Status pages with incidents and subscriptions |
| 0.6 | Manager high availability, worker takeover |
| 1.0 | First public release |
