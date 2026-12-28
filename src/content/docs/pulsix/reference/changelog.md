---
title: Changelog
description: Release notes for Pulsix.
sidebar:
  order: 6
---

## Unreleased

New and changed:

- **Access groups and run permissions.** Owners and admins can give a member single
  permissions on top of their role, personally or through an **access group** (*Settings →
  Organization → Access groups*), a named set of members. **Run templates** lets, for
  example, a viewer start runs, dry runs and retries of all templates or of selected ones,
  and cancel the runs they started; it never lets them edit templates, run ad-hoc commands
  or approve run requests. *All templates* includes templates created later. The member
  page's *Extra permissions* card is now the **Access** card, the member list has an
  *Access* column, and an extra permission a member had is now their personal permission
  *Approve waiting devices*. A template's *Overview* tab says who can run it (with **Give
  run permission…** for owners and admins), *Run* appears only on templates you may run,
  and the *Templates* page has an *I can run* filter. A new template setting, *Follow-up
  runs for people with a run grant*, decides whether such a run starts the template's
  follow-ups as configured (the default) or only those its starter may run, with *Run
  without follow-ups*. A holder's personal assistant token can ask for runs of the
  templates they may run; an operator or above still approves them. See [Access groups and
  permissions](/pulsix/user/access-groups/) and the [API
  reference](/pulsix/reference/api/#access-groups-and-permissions).
- **Upgrading with access groups.** Stop every manager before the new version starts.
  Extra permissions are carried over as personal permissions, but one added on a manager
  that was not upgraded yet while the upgrade ran is not: give it again afterwards. In the
  activity feed, a role change that drops permissions the new role includes now records
  them under the key `dropped_permissions` (it was `dropped_extra_permissions`, so a
  script or filter that reads the old key from activity entries finds nothing from now on), and its
  summary reads *changed member role to …; dropped permissions now in the role: …*. A
  member removal that took access with it reads *removed member and N access group
  memberships, M permissions*.
- **Redesigned host pages.** The host list and a host's page have the new look, in light
  and dark mode. With more than one zone the list is grouped by zone, each zone with its
  count and the health of its hosts; a zone folds and unfolds with a click, and the
  *Group by zone* chip, remembered per person, turns it off. The list has a new filter
  bar, a columns menu with drag handles, and *Open* in the row menu is a link the
  browser's own menu can open in a new tab or copy; a press anywhere on a host's row, or Enter on it, opens the host.
  The host page's header is a card with the facts, tags edited in place (Enter or a comma
  adds one, tags from facts are locked) and a summary strip whose *Open alerts* and
  *Agent* open their tabs; the tabs sit on its edge and show counts. Checks are a table
  whose rows open with an arrow (on a phone only the check and its status show), graphs
  draw the rules' warn and crit limits as dashed lines and break where results were
  dropped, and the alert timeline unfolds under the alert. Snoozing offers *1 hour*, *4
  hours*, *24 hours*, *Until a time* and *Until the alert's severity next changes*, also on
  the Alerts page. In the host, SSH access and credential dialogs a new zone, jump host
  or credential is created by typing its name and choosing *Create "name"*; the jump
  host is chosen on three cards and the key snippets are tabs with copy buttons. The SSH
  access dialog asks before discarding unsaved changes. Deleting a host, forgetting an
  item and removing a host from a group ask in a question that also shows a refusal.
  See [Hosts](/pulsix/user/hosts/), [Graphs](/pulsix/user/monitoring/#graphs) and the
  [API reference](/pulsix/reference/api/#conventions).
- **Redesigned Checks and Alerts pages.** The four pages under *Checks* (checks,
  monitoring groups, rules and item decisions) and the Alerts list have the new look, in
  light and dark mode. The *Checks* head names the four pages as links, with the open
  page's summary under the title and its *New …* button at the head's end (right under
  the title on a phone). Every list has the new filter
  bar, a columns menu and page sizes, and on a phone shows its rows as cards with a sort
  control. Monitoring groups are a tree with arrows, paged by top-level groups; a search
  lists them flat with their path, and a viewer opens a group's *Hosts* with a press on
  its row. In the check dialog the plugin is found by typing, the parameters follow the
  plugin's own order (a web check's URL first), the interval reads back as minutes or
  hours beside it (*= 5 min*), and probing points are a switch and a group picker.
  Assertions have a *Rows* | *Text* switch instead of *Edit as text*, a count, and a
  refusal shown on the assertion it names; text that does not follow the syntax is not
  saved until it is corrected. A rule's metric is found by typing, *For (seconds)* reads
  back the same way, and the expression editor marks a refusal where it is and lists it
  under the editor. The item decisions show
  a host decision's host by name, and the check is picked from the reported keys or typed.
  On the Alerts list an alert's timeline unfolds in a panel under its row (a press on the
  row, *Show timeline* / *Hide timeline*, Escape folds it) instead of a dialog, and every
  filter shows as a removable pill. Long values wrap inside their column instead of
  widening the table, the checks, monitoring groups and alerts mark the order they start
  in, and *Applies to* names a rule's monitoring group by its path. Deleting a check, group, rule or decision, and
  removing a server from a status page, ask in a question that stays open while it runs
  and shows a refusal inside it. See [Monitoring](/pulsix/user/monitoring/#changing-what-is-measured),
  [Rules and states](/pulsix/user/rules-and-states/), [Items](/pulsix/user/items/),
  [Alerting](/pulsix/user/alerting/#where-to-find-alerts) and [Working with
  lists](/pulsix/user/working-with-lists/).
- **Redesigned run pages.** The runs list, a run's page, the run requests list and a
  request's page have the new look, in light and dark mode; the event log and the
  differences keep their dark background in both. *Runs* and *Run requests* are two tabs
  of one page head, the second with the number of waiting requests. The runs list has the
  new filter bar (*Status* and *Kind*, the rest under **+ Filter**, each set filter a
  removable pill), names each run's template and zone instead of a short id, and shows
  cards on a phone. A run's page has a header with its status, its actions and the facts
  on one line, a menu of its sections (in a window narrower than 1280 pixels the page is
  one column with the menu on top), a host table that sorts by any column, and a new
  **Changes** section with each task's differences per host, unified or side by side.
  The event log can be searched, copied and downloaded, numbers its lines, shows each
  line's time in UTC, scrolls in its own box, and follows the newest line with *Follow*
  and *Jump to latest* (the *Follow* switch is no longer remembered by the browser); a
  changed task's line is amber. A link to a section, such as `#log` or `#vars`, opens
  the page at that section. *Run command* finds hosts by typing their name and says
  beside the dry run's flask icon why it has no dry run. On a
  request's page **Approve** and **Reject** sit in the header, with every notice above
  the picture. *Reject*, *Do not start follow-ups* and stopping an apply ask in a
  question that stays open while it runs and shows a refusal inside it. Fixed: while such
  a question runs, and while a delete question runs, the keyboard focus stays in the
  question instead of falling back to the page behind it. Fixed: *Cancel
  run* in the runs list's **⋯** menu now asks before it stops a Terraform apply, as the
  run page does, and the *Start this run anyway?* dialog now shows that the note goes
  into the audit log (before, only screen readers read it). See [Running and following a
  job](/pulsix/user/playbooks-and-jobs/#running-and-following-a-job), [Approve a
  run](/pulsix/user/assistant-access/#approve-a-run) and [Stopping an
  apply](/pulsix/user/terraform/plans-and-applies/#stopping-an-apply).
- **Host names on item decisions in the API.** The item decision answers carry
  `host_name` for a host decision, only for a caller who may read hosts; an assistant
  token with *Monitoring & alerts: read* but without *Inventory: read* gets the decisions
  without it. While servers are upgraded one by one, a decision may show its host by a
  short id until every server is upgraded. See the [API
  reference](/pulsix/reference/api/#item-decisions).
- **Redesigned sign-in, lock screen and first-run setup.** Sign-in is a centred card;
  the second-factor code is six boxes, sent with *Verify* or *Enter* (an incomplete code
  is refused with *Enter all 6 digits.*) and cleared again after a refused code. Notices
  and errors appear as boxes above the button. Forgotten password, reset, invitation and
  the pages without the app navigation (temporary password, second-factor setup, the
  offer to set a lock PIN) have the new look, the latter with a bar carrying the logo and
  *Sign out*, and fields lock while saving. The lock PIN is four boxes, asked for twice
  when set; a wrong PIN no longer shakes but is shown at the field with the attempts
  left. The first-run setup is a split page with the step list, a copy button for the
  setup-token command and a button that derives the organization's slug from its name. All
  of them follow the colour mode. An expired or used invitation link now says *This
  invitation is invalid or has expired. Ask for a new one.* See
  [Logging in](/pulsix/user/getting-started/#logging-in) and
  [First setup](/pulsix/admin/installation/first-setup/).
- **Redesigned personal account area.** *Security*, *Appearance*, *Notifications*,
  *Profile*, *API tokens* and *My activity* have the new look, with the bell and the
  version in the shell and light mode. Notifications are a table (events down, *In app* /
  *E-mail* / *Browser* across) showing what is in effect and where it comes from; density
  is three cards; the authenticator code is six boxes confirmed with *Confirm*, and the
  secret and recovery codes have copy buttons. Changing sign-in methods, and regenerating
  recovery codes, ask you to confirm it is you first; a refused regeneration says your
  current codes still work. A first second factor on a password-only account warns that
  API tokens were revoked, in the recovery-codes dialog or, for a passkey, in the passkey
  dialog with *Done*. Tokens and *My activity* are tables with a filter bar and a columns
  menu; a token secret is shown once and closed only with *Done*. See
  [Account and security](/pulsix/user/account-and-security/).
- **A redesigned app shell.** The top bar now carries breadcrumbs, the host search
  (`⌘K` / `Ctrl+K`; *Enter* opens the host list filtered) and the bell. The account menu
  at the foot of the sidebar shows your name, with *My account*, *API explorer*, a colour
  mode choice (*Light*, *Dark*, *System*) and *Log out*, and the version above it.
  Instance administrators find *+ New organization* in the organization switcher. On a
  narrow screen a menu button opens the navigation as a drawer. See
  [The interface](/pulsix/user/getting-started/#the-interface).
- **Sign in again in place.** When your session ends, Pulsix no longer takes you to the
  sign-in page. A dialog asks for your password and second factor, or a passkey; the page
  behind it is hidden, and unsaved input survives signing in as the same account. A
  different account lands on its own start page. See
  [When your session has ended](/pulsix/user/account-and-security/#when-your-session-has-ended).
- **Notices across the full width.** Notices about your session, a new version or demo
  mode appear as strips under the top bar.
- **Colour mode in the account menu.** It is the same saved choice as
  *Settings → Appearance*.
- **Light mode, as a preview.** *Settings → Appearance* has a *Colour mode* card with
  *Light*, *Dark* and *System*; *Dark* stays the default. Pages that have not been
  redesigned yet may still show colours meant for dark mode. See
  [Appearance](/pulsix/user/account-and-security/#appearance).
- **Error notifications stay until closed.** Warnings currently show the same way, as
  errors.
- **Dark mode contrast.** Secondary text is a little lighter, and chart lines have new
  colours that are easier to tell apart for people with colour blindness.
- **Some outlines now show their intended colour:** the underline of the selected tab,
  focused fields and error panels.
- **Upgrading.** Keep the managers and the web app on the same version. While managers are
  upgraded one by one, a chosen colour mode may not save and may show dark until every
  manager is upgraded.
- **Batch file values ending in a backslash.** On Windows, a value for a `.bat` or
  `.cmd` command that contains a space and ends in `\` is now refused, because it
  reached the batch file with the backslash doubled. A check sending such a value shows
  the command as `unknown`; a `default:` of that shape makes the agent refuse its
  `agent.yaml` when it loads it, so remove the trailing backslash before updating the agent. See
  [`agent.yaml`](/pulsix/reference/agent-configuration/#commands-that-take-values).
- **Jobs survive a brief database outage while they are prepared.** A run, connection
  test, command, bootstrap, key rotation or repository sync that Pulsix cannot prepare
  because its database is briefly unavailable goes back into the queue instead of
  failing, within `PULSIX_JOB_MAX_ATTEMPTS`, and waits 30 seconds (then longer) before
  the next try, so a database failover no longer ends it. See
  [Operations](/pulsix/admin/operations/#high-availability).
- **Mail settings after a master key change.** When the stored mail server password
  can no longer be read, the *Outgoing mail* page still shows the other settings and
  asks for the password again, instead of failing. See
  [Mail](/pulsix/admin/configuration/mail/).
- **Folder backups no longer depend on an old storage secret.** Backups to a folder
  keep working when a storage secret saved earlier for an S3 destination can no
  longer be read.
- **Run failure notifications.** Job templates have a *Notifications* tab, and each
  rule there covers *All runs* (manual, scheduled, webhook and follow-up) or *Manual
  runs only*; existing rules stay on manual runs. Administrators can add organization
  *Run rules* under *Settings → Notifications* for every run in the organization. The
  rules add up, and a channel gets one message per run. The in-app *Run failed* notice
  is now on by default for members who can see runs. See
  [Notifications](/pulsix/user/notifications/#webhook-and-template-runs).
- **Nested monitoring groups.** A group can have a parent, up to five levels deep.
  Checks, rules, maintenance windows, alert routes and the other things bound to a
  group reach the hosts of its child groups, and a child's own rule overrides its
  parents'. See [Monitoring groups](/pulsix/user/monitoring/#nested-groups).
- **Alerts for Proxmox VE clusters.** Eleven ready-made rules watch quorum,
  offline nodes, storages, guests that should run, backup age, high
  availability, Ceph and replication. A cluster-wide problem alerts once for
  the cluster, not once per node. Alert routes and maintenance windows can
  cover every cluster or one cluster. See
  [Proxmox VE](/pulsix/user/proxmox/#default-alerts).
- **Proxmox VE monitoring.** A new *Proxmox VE* check watches each node, its
  guests, storages and the cluster's quorum, high availability, Ceph and
  replication. It needs no setup in Proxmox VE. The node's host page offers to
  turn it on when it finds Proxmox VE. The new **Clusters** page groups the nodes
  of a cluster automatically and shows every guest with the node it runs on.
  A guest that runs its own agent is linked to its host page, and that page says
  which node and cluster it runs on. The agent reports three new facts:
  `machine_uuid`, `macs` and `pve_version`. Proxmox VE's per-guest network
  interfaces no longer show up in the network check. See
  [Proxmox VE](/pulsix/user/proxmox/).
- **Run requests are checked more closely.** An approval now also covers which
  credential and jump host a run uses (not only their names), the credential the
  repository is read with, and the current values of its variables, secrets included.
  The request page names the token that asked and warns when that token can no longer
  ask for runs; when the request changes while the page is open, **Approve** waits until
  you review the new version. A request for a host outside the template's limit is
  refused when it is made, and one token can have at most 20 requests waiting. The
  page's host list follows the template's limit, a refresh of gathered host facts no
  longer stops an approved run, and approving again after a start that failed partway
  starts only the hosts that did not run. A request still waiting when you update asks
  once to be reviewed again. Turning the follow-ups setting on or off no longer
  undoes another admin's change to assistant access made at the same moment, and
  the settings API takes either field on its own. The token pages describe each assistant
  area and say why an expired token cannot be edited. A run that was never started because
  its approval was withdrawn shows as *Not run*, not as failed. The inventory fields dialog asks
  before Escape discards your changes, and a paste into a code field longer than the
  field allows is cut to fit instead of refused. An agent that reconnects after a gap no
  longer closes and reopens its alerts while it sends its buffered results, and
  forgetting a metric also removes it from the per-location breakdown. An agent counts as offline after three of
  its own heartbeat intervals without contact (at least 90 seconds), so an agent set to
  report rarely no longer reads offline between its reports. See [Assistant
  access](/pulsix/user/assistant-access/#approve-a-run) and the [API
  reference](/pulsix/reference/api/).
- **Assistants can ask for schedules and webhook triggers**: a new token area lets an
  assistant ask for a schedule or trigger to be created, changed or resumed, or for a
  new trigger secret; a person approves each request on the run requests page, and only
  that person sees a trigger's secret, once. Pausing and deleting stay direct. See
  [assistant access](/pulsix/user/assistant-access/#schedules-and-webhook-triggers).
- **Webhook triggers can wait for a quiet moment**: deliveries in quick succession
  collapse into one run that starts once the sender has been quiet for the time you
  set (and at the latest after a maximum wait), with the last delivery's values. See
  [webhook triggers](/pulsix/user/webhook-triggers/#waiting-for-a-quiet-moment).
- A repository's sync now also reports the names of its vault-encrypted variables
  (never their values); an assistant cannot set an extra variable of such a name.
  Needs updated workers and a fresh sync.
- **A page per job template**: overview, variables, schedules, triggers, runs and the
  template's settings on one page with tabs, like a host's page. The job list in the
  API also gives each run's number of hosts (`host_count`).
- **Inventory values from assistants are plain text**: group values, host values and
  field defaults an assistant writes are marked and reach runs as plain text until a
  person changes them or accepts them as live, and changing them stops the schedules
  and triggers that would use them until a person reviews the change. See [assistant
  access](/pulsix/user/assistant-access/#what-the-assistant-can-read-and-set).
- **Assistants wait, search logs and set per-host values**: a job or request read can
  wait up to 25 seconds for a change; a job's log can be filtered by host, task, role
  and outcome (also in the API: `limit`, `host`, `task`, `role`, `state`, and
  `next_after` for paging); per-host group values can be set with a revision check and
  read merged per host; a repository shows its last synced commit. The host form says
  that the name is the inventory name. See [assistant
  access](/pulsix/user/assistant-access/#what-the-assistant-can-read-and-set).
- **Schedules and triggers stop after an assistant's change**: when an assistant
  changes a job template, an editor playbook or a repository they use, the schedule is
  paused and the trigger disabled until a person approves a review of the change. See
  [schedules](/pulsix/user/schedules/#paused-for-review-after-an-assistants-change).
- **Install agents with a playbook run**: a job template can *Enrol agents*. Its runs
  give each host without an agent its own single-use token as a host variable, masked
  in every log and revoked when the run ends; a person confirms the hosts when starting
  the run or approving an assistant's request. Scheduled, webhook, follow-up and dry
  runs get none. See [enrolling agents in a
  run](/pulsix/user/playbooks-and-jobs/#enrolling-agents-in-a-run).
- **Assistant run requests can ask for more, and pin the commit**: a dry run (with
  differences), fewer hosts, values for non-secret extra variables, and how long the
  request stays open (up to 24 hours). The request page shows the commit of the
  repository's last sync, and exactly that commit runs; approval waits while the
  repository syncs. *Sync first* lets the assistant sync and then ask. Syncing a
  repository that already has a sync waiting returns that sync instead of queuing
  another. After the update, each repository needs one sync before its run requests
  can be approved, and pinned runs need updated workers. See [assistant
  access](/pulsix/user/assistant-access/#what-a-request-can-ask-for).
- **Sleeping disks no longer make the host unknown**: the `smart` check reports
  `smart.power_mode` (`standby` or `active`), and while a disk sleeps its other
  readings and alerts wait as they are instead of turning *stale*; the disk is no longer
  forgotten after seven days asleep. Readings of an exported or missing ZFS pool wait
  the same way. Needs an updated agent. See [the hardware
  checks](/pulsix/reference/checks/#hardware).
- A check switched back on after it was not measured for a while starts afresh: its
  new alert opens at the first new reading, not at the time of the old one, and a rule
  that waits a number of minutes waits again.
- An item decision on a plugin's key (such as an ignore on `disk`) now also covers
  copied checks of that plugin (such as `disk-data`), as rules already did; a decision
  on the copy's own key still wins. See [items](/pulsix/user/items/).
- Switching a check off and on again, or taking a host out of monitoring briefly, no
  longer loses the alert's acknowledgement: an alert that opens again within an hour
  of closing *stale* keeps the acknowledgement and snooze of the previous one. See
  [when an alert closes](/pulsix/user/alerting/#when-an-alert-closes).
- **ZFS pools that come and go**: the `zfs` check takes a new list **optional_pools**
  for pools that are imported only now and then, such as a backup pool on a USB disk.
  While such a pool is exported it reads `EXPORTED` and the host stays as it is instead
  of turning *unknown*. A pool listed in **pools** that is not imported now reads
  `MISSING` instead of nothing; see [the hardware
  checks](/pulsix/reference/checks/zfs/).
- **Web checks send more than GET**: the `http` check takes a **method** (`HEAD`,
  `OPTIONS`, and with the new server setting `PULSIX_PROBE_WRITE_METHODS` also `POST`,
  `PUT`, `PATCH`, `DELETE`), up to 16 request **headers** and a **body**. Credentials
  still belong in a secret; header names that carry credentials or routing information
  are refused, and so is a secret whose header is one of the routing headers. See
  [method, headers and body](/pulsix/reference/checks/http/#method-headers-and-body).
- **PHP-FPM pools without a web server**: the `phpfpm` check can read a pool's status
  directly from its own address, `fcgi://127.0.0.1:9000/status` or
  `unix:/run/php/php8.3-fpm.sock:/status`, so no web server location is needed. See
  [reading a pool directly](/pulsix/reference/checks/phpfpm/#reading-a-pool-directly).
- **Resolve messages reach whoever was paged**: a route that reported an alert now
  always reports it closing, also when the alert dropped to a lower severity on its way
  back to normal. Before, a Critical-only route stayed silent about such an alert's
  resolution.
- **Acknowledgements and resolves reach everyone who was told**: an acknowledgement, or
  a voided one, now reaches every route that reported the alert, whatever its severity
  is now, and the channels of every escalation step that fired hear about the
  resolve and acknowledgements too, each channel once. When a message has to be cut to
  50 alerts, the alerts that closed are kept first.
- **ntfy, Pushover, Twilio SMS and PagerDuty**: four more services for webhook
  channels. PagerDuty opens an incident per alert and resolves it when the alert
  closes. See [ntfy, Pushover, Twilio SMS and
  PagerDuty](/pulsix/user/notifications/#ntfy-pushover-twilio-sms-and-pagerduty).
- **Resend after a partly failed e-mail** now goes only to the recipients the last
  attempt missed.
- **Hosts decide whether they probe for others**: a new `probes:` section in
  `agent.yaml` turns probing for other hosts off or adds address ranges the host never
  connects to. The host's *Agent* card shows whether it probes for others. The Pulsix
  server's excluded networks now also apply to IPv6 addresses that carry an excluded
  IPv4 address. See [probes](/pulsix/reference/agent-configuration/#probes-probing-for-other-hosts).
- **Slack, Mattermost and Telegram**: a webhook channel can be set to one of these
  services, and Pulsix writes a formatted message with severity colours, the alert list
  and a link — no body template needed. See [Slack, Mattermost and
  Telegram](/pulsix/user/notifications/#slack-mattermost-and-telegram).
- **Revoking a worker reaches every server**: a revoked worker's open runs are cut off
  on every Pulsix server instance within about a second, not only on the one that
  handled the revocation. Each instance with the worker endpoint keeps one more
  database connection open.
- **More from web servers**: `apache` reports its worker limit and busy workers against
  it; `nginx` reads the nginx Plus API (new **api_url**) for each server zone and
  upstream; `caddy` reads its upstreams' health (new **upstreams_url**). See [the web
  server checks](/pulsix/reference/checks/#web-servers).
- **Script checks pass values**: a command in `agent.yaml` can declare placeholders
  with a rule each (a pattern, a number range or a list), and a `script` check can pass
  values for them, such as a port or a log file; the host refuses anything its rule does
  not allow. See [commands that take
  values](/pulsix/reference/agent-configuration/#commands-that-take-values).
- **Assertions on device checks**: `snmp` checks take assertions on their values
  (`value("name")`), the response time and the device's uptime, with two new starter
  rules. Decimal values a device sends as floating point now read as written (`0.15`
  instead of `0.15000000596046448`). See [assertions](/pulsix/reference/checks/snmp/#assertions).
- **Assertions on TCP, DNS and TLS checks**: state what a good port, lookup or
  certificate looks like — the first line a service sends, the answers a name resolves
  to, the TLS version or days until expiry — with a severity per statement, as for web
  checks. Six new starter rules alert on them. See [assertions on the TCP, DNS and TLS
  checks](/pulsix/reference/checks/assertions/).
- **See what the agent collects**: an agent can show a read-only status page on its
  host — connection, identity, every check with the values as sent, facts, probes and
  recent log lines — turned on in `agent.yaml`. See [Status
  page](/pulsix/reference/agent-configuration/#status-page-what-the-agent-collects).
  The host's *Agent* card shows whether it is on.
- **Secret values stay on the host**: the agent replaces the values of secret fields
  with `[secret]` in everything it sends, so a database error that repeats a password no
  longer carries it to Pulsix.
- **Approvals bind follow-ups too**: the request page shows each follow-up's hosts and
  extra variables, and a follow-up whose hosts or variables changed after the approval
  fails instead of running. Approving a request again is refused when it would add a
  host to a zone the first attempt already covers; the page names the zones and hosts.
- **Approved runs stay on the approved hosts**: a run an assistant asked for stops with
  "the run's hosts changed after it was approved" if a host joined its targets between
  the approval and the run being queued, and approving a request again after a start
  that failed partway now always runs every remaining host once.
- **Client certificates for the database checks**: `mysql` and `redis` secrets take a
  CA file to check the server against (`tls_ca`, `tls_server_name`) and a client
  certificate (`tls_cert`, `tls_key`); `postgres` secrets take `sslcert` and `sslkey`.
  On Windows, `mysql` can read a server on a named pipe (`pipe`). A relative
  `sslrootcert` path is now refused; write it as an absolute path. See [secrets for the
  database checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks).
- **More database readings**: `postgres` reports each replica's lag and state on the
  server it streams from, `redis` reports its persistence (snapshot and append-only
  file status, time since the last snapshot, unsaved changes), and `mysql` can report
  the size of each schema with the new option **schema_sizes**. See [the database
  checks](/pulsix/reference/checks/#databases).
- **Container resource usage**: the `docker` check has a new option **resources**
  (off by default) that measures each running container's processor, memory, network
  and disk use, for up to 100 containers per host. See [resource
  usage](/pulsix/reference/checks/docker/#resource-usage).
- **More of CSS in page assertions**: `html(...)` selectors take the sibling
  combinators `+` and `~`, and new helpers such as `:only-child`, `:nth-last-child()`,
  the `-of-type` forms, `:empty`, `:root` and `:not()`; the `nth` forms take patterns
  like `2n+1`. See [selectors](/pulsix/reference/checks/http/#selectors).
- **Webhook mappings never replace a secret**: a job template trigger may no longer
  map a payload value onto a variable that holds a secret elsewhere — an inventory
  secret of one of the template's hosts, a variable the playbook declares as secret,
  or a variable the repository stores encrypted. Such a mapping is refused on save,
  and checked again on every delivery and when a waiting run is due; a refused
  delivery starts no run. See [mapping the
  payload](/pulsix/user/webhook-triggers/#mapping-the-payload-job-template-triggers).
- An SNMP v3 device that sets up the session but does not answer the request is asked
  once more before Pulsix judges it. If it still does not answer, the failure reason is
  the new `auth_or_lost` (credentials not accepted, or requests lost) instead of `auth`;
  a rule that lists `auth` should list `auth_or_lost` too. See [SNMP
  checks](/pulsix/reference/checks/snmp/#errors-and-down).
- After a maintenance window or silence ends, the next escalation step now always
  waits its full delay again, also after very short windows that previously went
  unnoticed; see [escalation
  ladders](/pulsix/user/notifications/#what-stops-a-chain-and-what-only-pauses-it). A
  result an agent collected exactly while it was reconnecting is no longer held back
  until the following reconnect.
- Running the agent's install command again (to upgrade it, or after removing it with
  `--keep-data`) no longer asks for a token when the agent's identity is still on the
  host; see [Upgrading the agent](/pulsix/user/agents/#upgrading-the-agent).
- A repository sync started anywhere in the browser tab now refreshes the
  repository, its playbooks and the templates' variable sources when it finishes,
  without keeping its run page open. The host list in the API can read given hosts
  by id (`?id=…`); see the [API reference](/pulsix/reference/api/).
- Smaller fixes on the playbook pages: the *Dry run* tab offers only the hosts
  within the template's limit, explains when the templates or the outline could not
  be loaded, and keeps long differences short; a repository playbook's text says
  when it is kept from an earlier sync and is read again once a sync you follow
  finishes. In the API, `If-Match: *` is accepted where `If-Match` is optional. See
  [Playbooks and jobs](/pulsix/user/playbooks-and-jobs/) and the [API
  reference](/pulsix/reference/api/).
- An invitation that expired without being accepted is deleted 30 days after it
  expired, when it also leaves the member list. See [Team and
  roles](/pulsix/user/team-and-roles/).
- **Repository playbooks show their text**: the *Editor* tab of a playbook from a
  repository shows its text as of the last sync, read-only, with *Check*, *Variables*
  and the *Outline*. **Saving a playbook someone else saved meanwhile** is refused
  instead of overwriting their version; a notice offers their changes, a reload, or
  saving yours anyway. See [Playbook pages](/pulsix/user/playbooks-and-jobs/#playbook-pages).
- **Dry runs**: a playbook's page has a *Dry run* tab that runs it in check mode with
  one of its templates, optionally on some hosts, some tags or the unsaved draft, and
  shows what each task would change, with differences. The *Editor* tab gains an
  **Outline** of plays, tasks and tags, and the run list a *Dry runs* filter. See [Dry
  runs](/pulsix/user/playbooks-and-jobs/#dry-runs).
- Playbooks have pages of their own instead of a dialog: an **Editor** tab with a check,
  the variables the playbook uses and its latest runs, a **Runs** tab with the
  playbook's runs, and a **Used by** tab with its job templates, schedules and webhook
  triggers. **New playbook** offers starters and choosing a playbook from a repository,
  and **Run…** starts one of the playbook's templates. See [Playbook
  pages](/pulsix/user/playbooks-and-jobs/#playbook-pages).
- Clicking anywhere in a row opens it: the item's page, or its edit dialog for lists
  without pages. See [Opening a row](/pulsix/user/working-with-lists/#opening-a-row).
- **Resend invitation** sends an invitation again with a new link. Expired invitations
  stay listed for 30 days, with their own *Resend* button. See [Inviting
  members](/pulsix/user/team-and-roles/#inviting-members).
- A host's *Inventory & facts* tab manages its group memberships: **Add to group…**,
  **Edit values…** and **Remove from group…**, with groups it is in through a subgroup
  listed greyed out. See [Hosts](/pulsix/user/hosts/).
- Playbooks, ad-hoc commands and a schedule's extra variables are written in a code
  editor with line numbers, colouring, search, two-space indenting and, for playbooks, a
  full-screen mode and **Ctrl+S** / **⌘S** to save. See [Playbooks and
  jobs](/pulsix/user/playbooks-and-jobs/).
- A value an item stops sending while its other values keep arriving (after a change to a
  check's settings, for example removing `body_contains`) is shown as *No longer
  reported*, is no longer judged, closes its open alert as *stale* and no longer keeps the
  host *unknown*. It is forgotten after the item expiry period (`PULSIX_ITEM_EXPIRY`), or at
  once with **Forget** on its row, which removes only that value. A failed collection does
  not count as a reading, so a disk the agent cannot open keeps its alerts open. See
  [Forgetting an item](/pulsix/user/items/#forgetting-an-item).
- On a web check, each assertion's actions (**Ignore …**, **Rules**, **Forget**) are in the
  assertion table; assertions are no longer listed a second time among the check's values.
- A local check the agent runs but the Pulsix server does not accept (usually an agent
  newer than the server) is now listed on the host's **Agent** card under **Problems with
  local checks** as *ignored by the server*, with the reason. See [Agent
  configuration](/pulsix/reference/agent-configuration/).
- The activity log says whether a secret was *created* or *replaced*.
- Every list works the same way: click a column name to sort (and bookmark the sort),
  choose and reorder the columns with *Columns*, page with a page size of 10, 25, 50 or
  100, and open the row menu with the **…** button or a right-click. Hosts, runs, alerts,
  users and activity are paged by the server and show the real total; "Load more" is gone
  from them. Actions that were buttons inside a row moved into the row menu: alert
  *Acknowledge*, *Snooze* and *Show timeline* (a dialog), jump host *Pin host key* and
  *Unpin host key*, and *Enable* and *Disable* on alert routes. See [Working with
  lists](/pulsix/user/working-with-lists/).
- The hosts list has an *Active runs* column that links to the host's live runs, a *With
  active runs* chip and the row entry *View active runs*; the runs list can filter by
  *Active*.
- *Settings* in the account menu opens a personal settings area with *Security*,
  *Appearance*, *Profile*, *API tokens* and *My activity*. *Appearance* sets the density
  (comfortable, standard, compact), the page size and the language, and lists your saved
  column choices. Instance administrators create organizations from the organization
  switcher. See [Account and security](/pulsix/user/account-and-security/#your-settings).
- A new lock PIN is exactly 4 digits, entered in four boxes. The lock screen unlocks as
  soon as the fourth digit is in. A PIN set under an earlier version keeps working and is
  marked *Older PIN* under *Settings → Security*. See [Lock
  PIN](/pulsix/user/account-and-security/#lock-pin).
- One navigation for all settings, in the sidebar, with *← Back to <organization>* on
  top. Settings pages are one column of cards: switches apply at once, forms save with a
  *Save* button that is active only after a change (with *Discard*), and bigger steps
  open a dialog. See [How settings are
  saved](/pulsix/user/account-and-security/#how-settings-are-saved).
- Personal API and assistant tokens: create tokens of your own with a role cap per
  organization, shown once. Organizations can turn them off (*Allow personal tokens*),
  list them on the API tokens page and revoke them, which blocks the person there until
  an administrator unblocks them. An assistant uses one address per organization
  (`/api/mcp/o/<organization>`); the connect script takes `--org`. An organization's
  assistant token now sees only the tools its owner's current role allows, and an owner
  who left the organization is refused when connecting. See [Personal
  tokens](/pulsix/user/account-and-security/#personal-tokens).
- The event log of a live run follows the newest event, with a **Follow** switch to turn
  that off. See [Playbooks and jobs](/pulsix/user/playbooks-and-jobs/).
- Lock your session with a PIN from the lock icon at the top of the page; the lock holds
  across reloads and tabs, and five wrong PINs end the session. Five minutes before a
  session ends, a dialog renews it in place with your password and a code or a passkey.
  An open tab tells you when Pulsix was updated and offers a reload. An administrator's
  second-factor reset also removes the account's lock PIN. See [Account and
  security](/pulsix/user/account-and-security/#sessions).
- The Pulsix version is shown in the sidebar header, next to the name.
- The API explorer can be opened from the account menu in the sidebar and from the
  API tokens page.
- Web assertions and failure reasons for synthetic checks. Every `icmp`, `tcp`, `http`,
  `tls`, `dns` and `snmp` check now says why it failed (`timeout`, `refused`, `dns`,
  `certificate` and so on) in a new `….failure` reading. The `http` check splits its
  time into name lookup, connect, TLS, first byte and transfer, counts redirects and the
  size of the body and reports the certificate's expiry and issuer; `tls`
  reports the issuer too. The new **assertions** parameter states what a good response is:
  status, timing, size, certificate, headers, body text or patterns, JSON values and
  HTML selectors, each as `pass`, `warn` or `crit` with the value seen. Alerts show the
  reason: the failure of a down check or the failed statement with what was seen, in the
  alert list, on the host, in the timeline and in notifications (webhook field
  `detail`). Seven rules are added to every organization, including `icmp.up`,
  `tcp.up`, `http.up`, `tls.up` and `dns.up` below 1 as critical, so a failing check now
  alerts at once, also right after the upgrade. SNMP v3 credentials the device refuses now
  read `snmp.up = 0` with the failure `auth` instead of an error, so the default rule
  *SNMP device unreachable* now raises a critical alert for them. See [Check
  plugins](/pulsix/reference/checks/server-checks/#default-rules).
- Assistant access: an AI assistant such as Claude can set up inventory, repositories,
  playbooks and job templates and read job logs through the Model Context Protocol, at
  `/api/mcp`. It needs an assistant token, which works only there and only within the
  areas chosen for it, and an owner or admin must turn assistant access on for the
  organization. The assistant never starts a run: it asks, and a person approves each
  run request in Pulsix against exactly what the run would use. Secrets stay out of its
  reach. See [Assistant access](/pulsix/user/assistant-access/).
- The activity feed names the API token a change was made with.
- Vantage points for synthetic checks: `icmp`, `tcp`, `http`, `tls` and `dns` checks can
  now be probed from agents of your monitoring groups as well as from the Pulsix server.
  Choose the groups, how many agents of each probe and a fail policy (`any`, `majority` or
  `all`) that decides when the check as a whole is down. The check's own readings carry
  that verdict, so existing rules and alerts keep working; the host page shows each
  location's status, response time and graph. Checks with a secret (so `snmp`) are probed
  from the server only. Agents need this release to probe, and a group used this way
  cannot be deleted. See [Vantage points](/pulsix/reference/checks/vantage-points/).
- ZFS pool health: the new `zfs` check reports, for each ZFS pool on a Linux host, its
  state, fill level, read, write and checksum errors, files with data errors, disks that
  are not online, scrub and resilver progress and the days since the last scrub. It
  needs the OpenZFS tools on the host; a host without ZFS reports zero pools. Nothing is
  added automatically; the [monitoring guide](/pulsix/user/monitoring/#watching-hardware)
  has example rules. See [Check plugins](/pulsix/reference/checks/zfs/).
- HTTP checks can read values out of a JSON answer and send credentials. **json_values**
  lists entries such as `queue_depth=$.queues[0].depth`; a number becomes a graphable
  reading, a string or boolean a text reading. Paths use a supported subset of JSONPath,
  with limits that keep a monitored service from overloading Pulsix. **secret** names an
  organization secret with a login, a bearer token or a header of its own; credentials are
  never sent to another host after a redirect. See [HTTP checks](/pulsix/reference/checks/http/).
- SNMP checks: watch switches, routers, printers, UPSs and other devices without an agent.
  The Pulsix server asks the host's address over SNMP v2c or v3 and reports whether the
  device answers, the response time, the uptime, the values of the objects you list by
  OID, and for every interface its status (`up`, `down`, `admin_down`), throughput and
  errors. Two rules, "SNMP device unreachable" and "Interface down", are added to every
  organization; existing hosts get no SNMP check until you add one. See [SNMP
  checks](/pulsix/reference/checks/snmp/).
- Organization secrets: *Settings → Organization → Secrets* stores the credentials of
  such devices once for the organization. Values are write-only, only members who may
  manage credentials can change them, and a secret that a check still uses cannot be
  deleted. See [Organization secrets](/pulsix/user/organization-secrets/).
- Local checks: define checks on the host itself in the `checks:` section of `agent.yaml`.
  Each has a key starting with `local-`, a plugin, an interval and parameters; a bad entry is
  refused with its line and the others keep running. They start with the agent, even while
  Pulsix cannot be reached, and follow edits to the file within about a minute. The host's
  Checks section shows them as "Defined on the host", read-only, rules judge their metrics,
  and the Agent card lists "Problems with local checks". New check definitions can no longer
  use a key starting with `local-`. Update the agent before adding `checks:`: an older agent
  refuses the whole file and loses its secrets and commands. See [Checks: defined on the
  host](/pulsix/reference/agent-configuration/#checks-defined-on-the-host) and [Local
  checks](/pulsix/user/monitoring/#local-checks).
- Script checks: run your own programs as checks, such as an existing Nagios plugin or a
  small script that prints JSON. You list the commands by name in the host's `agent.yaml`
  (`commands:`) and a `script` check runs them; the status, message, exit code, duration
  and the numbers a script reports become readings that rules can judge. Two rules, "Script
  reports critical" and "Script reports warning", are added to every organization. Update
  the agent before adding `commands:`: an older agent refuses the whole file and loses its
  secrets. See [Script checks](/pulsix/reference/checks/script/) and [Commands: your own
  programs](/pulsix/reference/agent-configuration/#commands-your-own-programs).
- Removing the agent takes one command: run the install command with `--uninstall` on
  Linux and macOS, or `-Uninstall` in PowerShell on Windows, optionally with
  `--keep-data` (`-KeepData`) to keep the agent's identity. The agent stays registered
  in Pulsix until you revoke or delete it on the *Agents* page. See [Removing the
  agent from a host](/pulsix/user/agents/#removing-the-agent-from-a-host).
- Upgrading the agent: running the install command again now restarts the agent on
  Linux and refreshes its service definition, and on Windows the install waits for the old agent to stop. On Linux, run
  the command once on each existing host to get the network facts and the network check
  working there.

- Retention per organization: an organization admin can choose to keep measurements and
  state history for 30, 90 or 365 days (*Settings → Organization → General →
  Monitoring*, *Keep measurements for*); the default stays the installation's maximum.
  The operator sets that maximum with the new variable `PULSIX_SAMPLE_RETENTION`
  (7 to 365 days, default 90, so nothing changes without it, unless you changed the 90-day retention by hand in the database: set the variable to that value before upgrading, or the first start resets it to 90 and the older data is dropped). **Lowering the variable
  deletes the older data** right after the next start, at the latest within a day, and
  every server instance must use the same value. Graphs gain the ranges 30 days and
  90 days where the retention covers them. The 5-minute and hourly aggregates and
  365-day graphs are still planned. See [Retention](/pulsix/admin/configuration/retention/).
- Client hosts: a host is now a server (the default; every existing host) or a
  client, a notebook or desktop that is off by design. A client whose agent is offline
  shows as Off and is not judged: no host-wide alert opens and its open alerts stay (an
  escalation already running continues). It is
  judged normally when back, and an optional warning, "not seen since", opens after the
  number of days set under Settings, Organization, General, Monitoring (14 by
  default, 0 for none). Nothing changes until you mark a host as client. See [Servers
  and clients](/pulsix/user/hosts/#servers-and-clients) and [When a client is
  off](/pulsix/user/monitoring/#when-a-client-is-off).
- Advisory counts: the `postgres` check reports `pg.databases_unreported` and the `docker`
  check `docker.containers_unreported`, the number of databases or containers left out of
  the report, so a rule can warn that something is not being watched. The agent on the
  host must be updated.
- Hardware readings that disappear: `temperature` and `smart` now show "<reading> is no
  longer reported" for a limit or SMART value a sensor or disk stops stating, instead of
  keeping its last value, and `smart.devices` says "no device with SMART data" only when
  a disk answered without SMART data; the agent on the host must be updated for both. See [The hardware
  checks](/pulsix/reference/checks/#hardware).
- Items taken off a check's list (a mount, interface, service, database, sensor, disk or array) are no
  longer judged: they stop counting towards the host's state and their open alerts close
  as stale. This can close alerts right after the upgrade.
- Expiry after an outage: an item whose whole check stopped reporting on a host with an agent is not forgotten
  automatically for about 24.5 hours after the Pulsix server is upgraded, or after an
  agent has been silent for more than 24 hours, so a long-interval check can report
  again first. Hosts without an agent and items with a still-reporting sibling are
  unaffected. See [When a host goes
  quiet](/pulsix/user/monitoring/#when-a-host-goes-quiet).
- Agents: the Agents page and each host's agent card show whether the agent runs the
  current monitoring configuration. See [The agents list](/pulsix/user/agents/#the-agents-list).
- Alert rules for every check: a rule now applies to every check of its type, whatever
  the check's key, so a second `http` check on a host or a disk check copied under another
  key is judged like the default one. This includes the starter rules, so such checks can
  raise alerts they never raised before. A rule on one item takes the check as well as
  the item, and ignore and watch decisions for items accept any check key. A decision still
  names exactly one check key: an existing ignore on `disk` does not cover the same item of
  a copy under another key, so add a decision for that key after upgrading (older releases
  refuse such keys, so it cannot be done beforehand). Consider a maintenance window around
  the upgrade if you run copied checks on many hosts. See [Where a
  rule applies](/pulsix/user/rules-and-states/#where-a-rule-applies) and
  [Decisions](/pulsix/user/items/#decisions).
- Web server checks: four new checks, `nginx`, `apache`, `caddy` and `phpfpm` (PHP-FPM),
  that read the status page of a web server on the host. They report whether the server
  answers, busy connections or workers, requests per second and, for PHP-FPM per pool, the
  listen queue and how often the process limit was reached. The page is not switched on
  for you, and a page that needs a login uses a secret in the host's `agent.yaml`. They
  are not set up for you, and the agent on the host must be updated. See [The web server
  checks](/pulsix/reference/checks/web-server-checks/), [Secrets for the web
  server checks](/pulsix/reference/agent-configuration/#secrets-for-the-web-server-checks)
  and [Watching web servers](/pulsix/user/monitoring/#watching-web-servers).
- Database checks: three new checks, `postgres` (PostgreSQL 10 and newer), `mysql` (MySQL
  8.0 and newer, MariaDB 10.5.9 and newer) and `redis` (Redis 5 and newer, Valkey). They
  report whether the server answers, connections against the maximum, replication state and
  lag, and per server `pg.database_size_bytes`, slow queries or memory against the
  limit and evicted keys. Where the server is and how to log in is a secret in the host's
  `agent.yaml`, so no password is stored in Pulsix. They are not set up for you, and the
  agent on the host must be updated. See [Secrets for the database
  checks](/pulsix/reference/agent-configuration/#secrets-for-the-database-checks),
  [Watching databases](/pulsix/user/monitoring/#watching-databases) and [the database
  checks](/pulsix/reference/checks/database-checks/).
- Agent configuration file: an agent can read an optional `agent.yaml` on the host that
  holds named secrets, such as a database password, for checks to refer to. The file is
  re-read every minute, its values never leave the host, and the host page shows its
  state. The agent must be updated; the database checks use it. See [The configuration
  file](/pulsix/reference/agent-configuration/#the-configuration-file-agentyaml).
- Forgetting items that are gone: an item that delivered nothing for seven days (by
  default) while its host kept reporting is forgotten automatically, and a **Forget**
  action on the host page does it at once for an item whose values are all stale.
  Current values, rule states and state history go, open alerts close as *forgotten*,
  graphs stay. A host whose agent is offline keeps its values, even when checks from
  the Pulsix server keep running against it. The period is set with
  `PULSIX_ITEM_EXPIRY` (at least `48h`, `0` turns it off). After an upgrade the first
  round can forget many long-quiet items at once, and so close many open alerts at
  once: each one sends a close notification on every route that notifies on closes.
  Set `PULSIX_ITEM_EXPIRY=0` before upgrading to avoid that. See [Forgetting an
  item](/pulsix/user/items/#forgetting-an-item).
- Hardware checks: three new checks, `temperature` (the sensors Linux, macOS and
  Windows report), `smart` (disk health, temperature, sector and NVMe wear counters,
  through smartmontools, which you install on the host) and `raid` (Linux software
  RAID state and rebuild progress). They are not set up for you — add them to the hosts
  that have the hardware — and the agent on the host must be updated. See [Watching
  hardware](/pulsix/user/monitoring/#watching-hardware) and [the hardware
  checks](/pulsix/reference/checks/#hardware).
- Docker container checks: a new `docker` check shows each container on a host with its
  state, health, restart count and exit code, and how many are running. Watch every
  container, or only those with a label (`pulsix.monitor` by default); a container
  with the label set to `false` opts out. It is not set up for you — add it to the
  hosts that run Docker — and the agent on the host must be updated. See [Watching
  Docker containers](/pulsix/user/monitoring/#watching-docker-containers) and [the docker
  check](/pulsix/reference/checks/docker/).
- Agents for Windows and macOS. The **Enrol agent** dialog now shows a command for
  Windows (PowerShell as administrator) next to the one for Linux and macOS; the
  agent runs as a service on each system and monitors it with the same checks. The
  `service` check watches Windows service names and macOS launchd labels. On Windows
  there are no load averages and no inode usage. A host name given to a new agent is
  now lower-cased, without a trailing `.local`. Linux agents need no update. See
  [Installing an agent](/pulsix/user/agents/#installing-an-agent) and [Check
  plugins](/pulsix/reference/checks/platforms/).
- Web and port monitoring: five new checks run on the Pulsix server instead of on the
  host — `icmp` (ping), `tcp` (a port, optionally with the service's greeting), `http`
  (status code, response time, text in the page), `tls` (certificate validity and days
  until it expires) and `dns`. They need no agent, so a host with only an address can
  be monitored. Nothing is set up for you; agents need no update. The server never
  checks its own loopback, link-local or cloud metadata addresses, nor the networks in
  the new `PULSIX_PROBE_DENY_CIDRS`, which the Docker Compose file sets to the
  installation's own network. See [Web and port monitoring](/pulsix/user/monitoring/#web-and-port-monitoring).
- Two new checks for every organization, existing ones included: `network` reports
  each interface's received and sent bytes, errors and dropped packets per second,
  and `uptime` the seconds since the host started, so a rule can catch a restart.
  An organization that already has a check of its own under either name keeps it.
  Agents need the new version to report them. See [Check
  plugins](/pulsix/reference/checks/).
- A host you already added can get an agent: **Enrol agent** on its **Agent** card
  binds the token to that host, which keeps its inventory, variables and run history.
  See [Installing onto a host that already exists](/pulsix/user/agents/#installing-onto-a-host-that-already-exists).
- Copy buttons work when Pulsix is reached over plain HTTP: where the browser offers
  no clipboard access, a fallback copies the text, and if that fails too a message
  says to press Ctrl+C (Cmd+C on a Mac).
- The Docker Compose file publishes the agent and worker port (8444) on the host.
  Before, agents on other hosts could not connect to a Compose installation until
  the port was published by hand. See [Workers on other
  machines](/pulsix/admin/installation/docker-compose/#workers-on-other-machines).
- A job template's extra variables can follow its playbook. Every repository sync
  now discovers the repository's playbooks — the template dialog picks one from that
  list — and reads the variables they declare: role argument specs, `vars_prompt`, a
  sidecar file next to the playbook, and inline `# pulsix:` markers on play variables.
  Each template has a variables page with a sync mode (*Off*, *Manual* or
  *Automatic*), *Sync now* with a preview of added, changed, adjusted and gone fields,
  and badges for what needs review. A field never disappears without a person
  confirming it, and a sync never overwrites a field you adjusted. See [Template
  variables](/pulsix/user/playbooks-and-jobs/#template-variables) and the new
  [Variable sources reference](/pulsix/reference/variable-sources/).
- Inventory groups, job templates and shared job templates share one variable
  editor: a full-width field list, one field at a time in a dialog, sub-fields of a
  repeater or object edited inline in their row, and an *Active* switch per field. An
  inactive field is hidden from the forms and its value is kept but not sent to runs.
  A template's extra variables moved from its dialog to its variables page. See
  [Variable schema](/pulsix/user/inventory-and-variables/#variable-schema).
- A run receives the values of a template's active fields only; values of inactive
  or removed fields stay stored and are no longer sent, also when a schedule or
  webhook trigger overrides them.
- Job templates carry a revision: reads return an `ETag`, writes accept an optional
  `If-Match`, and a write that races another answers `412`. New API routes read and
  write a template's variables, link them to the playbook, preview and apply a sync,
  and list a repository's discovered playbooks. A shared job template's playbook path
  must be written the way a sync lists it. See [API](/pulsix/reference/api/#job-templates-and-their-variables).
- A shared job template's values must match its variable schema: undeclared keys and
  values that do not fit are refused on save, and a value an existing definition held
  under an undeclared key is no longer sent to runs. A prompt with a default in
  `vars_prompt` is no longer required, and a field that comes back over a kept value
  that no longer fits is held for review instead of being added automatically. Saving
  a template's other settings no longer needs every required variable to have a value,
  and changing a linked template's playbook switches an automatic link to manual until
  you preview the new playbook. A secret stored under a field that is not secret is
  never sent to a run. See [Shared resources](/pulsix/admin/shared-resources/) and the
  [Variable sources reference](/pulsix/reference/variable-sources/#vars_prompt).

- Inventory groups, runs, workers, agents, checks, rules, monitoring groups, item
  decisions and notification channels follow the host page's pattern. A group and a run
  get a page with a sidebar and sections (the group's settings are now the *Edit group*
  dialog), list rows open their page, and the buttons that sat in the rows are now in
  each row's ⋯ menu. See [Inventory groups](/pulsix/user/inventory-and-variables/#the-group-page),
  [Playbooks and jobs](/pulsix/user/playbooks-and-jobs/#running-and-following-a-job)
  and [Workers](/pulsix/admin/configuration/workers-and-zones/#the-workers-page).
- *Run template…* on the host page and in a host row's ⋯ menu starts a job template
  on that one host. See [Hosts](/pulsix/user/hosts/#running-a-template-on-one-host).
- Changing a host's tags in the sidebar no longer turns tags that come from facts into
  fixed tags, and a tag or SSH change made while someone else edits the same host no
  longer overwrites their change: Pulsix offers *Reload* instead.
- Invitation links carry their code after a `#`, so it no longer reaches the server's
  request log. Links sent before keep working.
- Roles are shown by name everywhere (*Viewer*, *Operator*, *Admin*, *Owner*), and an
  account whose invitation is still open can be reactivated. The organization list
  counts only active members.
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
- *Settings* has a navigation on the left instead of tabs, grouped into
  *Organization*, *Alerting* and *Instance*. Every former settings address still
  works. A new *General* page renames the organization.
- Shared repositories, job templates and check definitions each have a list page,
  and are created and edited on a page of their own instead of a dialog; leaving
  with unsaved changes asks first. See
  [Shared resources](/pulsix/admin/shared-resources/).
- Clicking a member opens their member page, where owners and admins change the role
  or remove the member; it replaces the role dialog. See
  [Team and roles](/pulsix/user/team-and-roles/#the-member-page).
- Instance administrators get a *Users* page listing every account, and an account
  page with actions to help someone who is locked out: send a password reset link,
  set a temporary password, reset the second factor, end all sessions, deactivate and
  reactivate. Each asks for the administrator's second factor again and is not
  available on one's own account. The person is notified by e-mail when outgoing
  mail is configured. See
  [Users and organizations](/pulsix/admin/users-and-organizations/).
- *Forgot password?* on the sign-in page e-mails a link to choose a new password,
  valid once for 60 minutes. Without outgoing mail the page says to ask an instance
  administrator. A reset never signs you in and never skips the second factor.
- Signing in with a temporary password leads to *Choose a new password* before
  anything else, also when signing in with a passkey.
- *Account → Security* has a *Password* card to change your password; your other
  sessions end. See [Account and security](/pulsix/user/account-and-security/#password).
- Instance administrators get an *Organizations* page and create organizations from
  *New organization* there or in the organization switcher.
- Passwords need at least 12 characters everywhere, including when accepting an
  invitation (it was 8 there).
- A run of a repository playbook finds the roles installed from `requirements.yml`
  (after the playbook's own `roles/`), and the variables read finds their argument
  specs too. See [Variable sources](/pulsix/reference/variable-sources/).
- The variables page and the template list name the values a run leaves out because
  a secret is stored under a field that is no longer a secret (*N not sent to runs*).
- A host's run list is faster on large installations.
- Runs install the roles **and collections** their repository's requirements files
  (`requirements.yml`, `roles/requirements.yml`, `collections/requirements.yml`) name,
  once per commit on each worker, and reuse the install for later runs of that commit.
  The run log shows what was installed or reused; a failed install fails the run before
  the play starts. With `PULSIX_WORKER_PLAY_UID` set, the install runs as that uid and
  can only write into its own cache entry. See
  [Playbooks and jobs](/pulsix/user/playbooks-and-jobs/).
- The variables read finds a playbook's roles where a run does: `roles/` next to the
  playbook, the roles installed from `requirements.yml`, then the playbook's own
  folder. A role a playbook in a subfolder took from the repository root's `roles/` is
  now reported as not found, as the run reports it. See
  [Variable sources](/pulsix/reference/variable-sources/).
- Two people editing an inventory group's variable schema no longer overwrite each
  other: the second save asks to reload, as the values already did.
- The variables read looks a role up exactly where a run finds it, for names with a
  `/` too, and treats a file in a role's place as a role without content. After the
  next sync a template can gain fields from roles found now, or lose those of a role a
  file or an earlier place now shadows; check the templates' variables pages. See
  [Variable sources](/pulsix/reference/variable-sources/).
- A run or sync cancelled while the worker is still fetching the repository now ends
  as *cancelled* instead of failed.
- With `PULSIX_WORKER_PLAY_UID` set, roles and collections install on a worker that
  runs with a restrictive umask (077) too; before, the install failed with
  "permission denied".
- A repository subfolder entered with a leading slash (`/ansible`) no longer makes
  every run of the repository fail, and one written as `./ansible` or `ansible//` no
  longer stops the sync from reading its playbooks. Subfolders are stored without
  leading, trailing or doubled slashes, and the upgrade rewrites existing ones; sync a
  repository whose playbooks were not discovered. A shared repository's subfolder now
  follows the same rules as your own repositories'.
- Template variables now come from roles inside collections too — named in full
  (`namespace.collection.role`) or short through a `collections:` list — from the
  collections next to the playbook and those installed from `requirements.yml`, in
  the order a run finds them. After the next sync a template can gain fields from
  those roles; check the templates' variables pages. See
  [Variable sources](/pulsix/reference/variable-sources/).
- Workers free the disk space of deleted repositories: at start and every six hours
  they remove the copies of repositories your organization no longer has, together
  with their installed roles and collections. A worker under a manager that has not
  been upgraded yet keeps them.

Security fixes:

- A password reset link is only sent by *Forgot password?* to an account with a
  confirmed second factor. For an account without one — after an administrator reset
  its second factor, or when none was ever set up — no link is sent and the page
  answers as for an unknown address; an instance administrator sends a reset link or
  sets a temporary password instead. See
  [Account and security](/pulsix/user/account-and-security/#forgot-your-password).
- A repository URL must not contain a username, password or token: it is refused when
  you save it, for your own and for shared repositories, and a URL saved with one
  earlier is shown with the secret hidden. Attach the token or key as the repository's
  credential instead, and rotate a token that was part of a URL. Saving the form with
  the hidden URL keeps the stored one. See
  [Playbooks and jobs](/pulsix/user/playbooks-and-jobs/#sources).
- A worker that already holds a copy of a repository now updates it from the
  repository's current URL; before, it kept fetching from the URL it had cloned from.
- Run logs also hide a secret printed through `to_yaml`, `to_nice_yaml` or the
  `urlencode` filter.
- Starting a factor setup, or signing in with a passkey, just before an administrator
  resets the account's second factor can no longer leave a second factor or a session
  behind.
- The variables read of an editor playbook is stored up to 1 MiB; a larger result is
  shown as incomplete with its fields left out, and the template's variables page says
  to shorten the playbook and save it. See
  [Variable sources](/pulsix/reference/variable-sources/#editor-playbooks).
- A number of 1e21 or more, or below 1e-6 (zero aside), integers of 22 digits or more
  included, is no longer a form value in the variables a playbook declares: a marked
  variable holding one is not a field, a role argument default is dropped, and each gets
  a warning; as a choice or a text option's default it stays text. For repository
  playbooks this applies once workers are upgraded; an editor playbook saved earlier
  keeps its stored read until it is saved again. See
  [Variable sources](/pulsix/reference/variable-sources/).
- Setting up a second factor in a session that an administrator's reset has ended
  fails with *login required*; sign in again first.
- A host whose rule evaluation takes more than 30 seconds is skipped for 60 seconds
  and logged, instead of holding up the other hosts. See
  [Troubleshooting](/pulsix/reference/troubleshooting/).
- Check labels are at most 512 bytes (a longer one is refused) and error texts are cut
  at 2048 bytes; an agent that floods the manager with results is slowed down. See
  [Check plugins](/pulsix/reference/checks/how-checks-work/#limits-on-what-an-agent-reports).
- Run logs no longer show a password or token that is part of a URL when it contains
  `/`, `?` or `#`, or when a token stands alone before the `@`. A URL with an `@` later
  in its path is shown without its host in those messages.
- Only instance administrators can create organizations; the API refuses everyone
  else.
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

- Every run of a repository with requirements files now installs them: a worker that
  cannot reach the galaxy server or the git hosts they name fails those runs (vendor
  sources into the repository for offline workers). `ansible-galaxy` gets a narrower
  environment than a play: no system or global git configuration, only proxy, CA,
  library, locale and `PATH` variables, and git sources over https, http, ssh or git
  only. Requirements files that installed before may now be refused: YAML anchors,
  aliases, merge keys or tags; more than one document or duplicate keys; YAML 1.2
  syntax; a role's `src` or `name`, or a collection's `name` or `source`, written as a
  number such as `1e3` (put it in quotes); text that is not plain UTF-8; files over
  512 KiB; `include:`; a role without a plain `name:`; a collection name that is not `namespace.name`; local sources
  outside the repository, unreadable to the worker or holding `*`, `?` or `[`;
  Mercurial sources (`hg+…` or `scm: hg`); values starting with `-`; a git
  subdirectory outside the checkout; and installs that contain hard links, links leading out of the install or
  special files. The run log names the reason.
- A worker whose `PULSIX_WORKER_DATA_DIR` contains anything but letters, digits and
  `. _ / + @ = -` refuses to start. Move the data directory with its contents (it holds
  the worker's identity unless `PULSIX_WORKER_IDENTITY_DIR` is set) before upgrading.
- The first start after this upgrade fills the per-host run list once from the run
  history. Stop every manager before the new version starts: runs an old instance
  creates while the new one upgrades never appear in their host's run list. See
  [Upgrades](/pulsix/admin/operations/#upgrades).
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
