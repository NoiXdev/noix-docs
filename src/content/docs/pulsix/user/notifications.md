---
title: Notifications
description: E-mail and webhook channels, what Pulsix sends through them, and the delivery log
sidebar:
  order: 4.7
---

A *channel* is where Pulsix sends a message: an e-mail list or any HTTP endpoint
that accepts a webhook. Channels are shared by the whole organization and managed
under *Settings → Alerting → Notifications*. Schedules decide what goes to which channel for
job runs (see [Schedule notifications](#schedule-notifications)); [alert
routes](#alert-routes) decide it for alerts.

## Channels

| Kind | What it sends |
|---|---|
| **E-mail** | A plain-text message to each recipient of the channel (up to 20 addresses), through the instance's outgoing mail settings. Everyone gets their own copy addressed only to them, so recipients of the same channel do not see each other's addresses. If the mail server refuses one address, the others are still delivered, and only the address that was refused is tried again. |
| **Webhook** | An HTTP `POST` (or `PUT`) to a URL of your choice, with your own headers and an optional signature. Set to a service — **Slack**, **Mattermost**, **Telegram**, **ntfy**, **Pushover**, **Twilio SMS** or **PagerDuty** — Pulsix writes the message for it itself; see [Slack, Mattermost and Telegram](#slack-mattermost-and-telegram) and [ntfy, Pushover, Twilio SMS and PagerDuty](#ntfy-pushover-twilio-sms-and-pagerduty). |

E-mail channels need the instance's outgoing mail settings. Without them the e-mail
kind cannot be chosen, and a note above the channel list says so. An instance administrator sets them up
under *Settings → Instance → Outgoing mail*.

A webhook's URL, its header values and its signing secret are stored encrypted and
are never shown again. The channel list shows only the URL's scheme and host. When
you edit a channel, leave these fields empty to keep what is stored.

### Slack, Mattermost and Telegram

A webhook channel has a **Format**: **Generic webhook** (you write the body, see below)
or one of the services. With a service chosen, Pulsix writes the message itself — with
a colour by severity, the alerts or run details as a short list and a link to Pulsix —
so no body template is needed and the template field is hidden. Changing the format of
an existing channel needs the URL entered again.

- **Slack:** create an incoming webhook in Slack and paste its URL. The message shows a
  colour bar (red critical, yellow warning, grey unknown, green resolved or succeeded)
  and an *Open in Pulsix* button.
- **Mattermost:** create an incoming webhook in Mattermost and paste its URL. The
  message is a coloured card whose title links to Pulsix.
- **Telegram:** create a bot with BotFather and add it to the group or channel. Enter
  the URL `https://api.telegram.org/bot<your bot token>/sendMessage` — the token is part
  of the URL, stored encrypted and never shown again — and the **chat ID**: a number
  such as `-1001234567890` for groups and channels, or a public `@username`. The message
  starts with a coloured dot for the severity.

A message about several alerts takes the colour of the most severe one that is still
open; alerts that closed count as resolved. Each service limits the size of a message:
when there is more than fits, the message lists as many entries as fit and ends with
"… and N more". Names and texts from your hosts and checks are written so they cannot
mention people (`@channel`, `@here`) or turn into links. **Send test** sends a test
message in the chosen format, which confirms the URL — and for Telegram the chat ID.
Headers and the signature still work with a format, for setups with a relay in front
of the service; a `Content-Type` header is not allowed, because the format sets it.

### ntfy, Pushover, Twilio SMS and PagerDuty

The same **Format** list has four more services. Their secrets are stored encrypted and
never shown again; leave the fields empty when editing to keep them, and enter them again
when you change a channel's format.

- **ntfy:** paste the topic's address, for example `https://ntfy.sh/your-topic`; your
  own server works too. For a protected topic add a header `Authorization` with the
  value `Bearer <access token>` — it goes with every message to the channel's URL, also
  after you change the URL, until you remove the header. Messages carry a title, a
  priority by severity, an icon and a link back to Pulsix.
- **Pushover:** no URL. Enter the application token and the user or group key. Critical
  messages go out at high priority, good news at low priority; emergency priority is
  never used. Messages follow Pushover's own length limits.
- **Twilio SMS:** enter the Account SID, the auth token, the sender (a Twilio number or
  an alphanumeric sender ID) and one recipient number in international format — one
  channel per recipient. **Every message, Send test included, is a billed SMS**; the
  page asks before a test. A message is at most two SMS segments and is shortened with
  "… and N more" when needed. Changing the Account SID needs the auth token again.
- **PagerDuty:** enter the integration (routing) key of an Events API v2 integration and
  choose the region (US or EU). Each alert opens its own incident; acknowledging or
  snoozing it in Pulsix acknowledges the incident, and closing it resolves the incident.
  An alert that is already closed when its message goes out — for example after
  PagerDuty itself was unreachable — is sent as resolved, so no incident is left open
  for it. Failed runs and schedules that could not start open an incident, skipped
  schedules a warning; successful runs, the weekly digest and **Send test** are change
  events, which page nobody. One message carries at most 50 alerts; alerts beyond that
  in the same moment get no PagerDuty event. Alerts that closed are kept first when a
  message is cut, so an incident Pulsix opened is still resolved.

A message that has to reach a service in several requests (PagerDuty, one per alert)
continues where it stopped when a request fails: nothing that already arrived is sent
twice, and the delivery log names the requests that failed.

### Webhook body

Without a body template, the body is the message as JSON:

```json
{
  "kind": "run.finished",
  "at": "2026-09-22T01:04:12Z",
  "org": { "id": "…", "slug": "acme", "name": "Acme" },
  "categories": ["failure", "change"],
  "schedule": { "id": "…", "name": "Nightly OS patching" },
  "template": { "id": "…", "name": "patch-all" },
  "run": {
    "id": "…", "result": "failed", "hosts": 12, "hosts_ok": 11,
    "hosts_changed": 9, "hosts_failed": 1, "hosts_no_result": 0, "hosts_excluded": 0,
    "started_at": "…", "finished_at": "…", "duration_seconds": 252
  },
  "url": "https://pulsix.example.com/o/acme/runs/…"
}
```

The host counts of a finished run always add up: `hosts_ok` + `hosts_failed` +
`hosts_no_result` equals `hosts`. A host is counted under `hosts_no_result` when the
run never learned how it fared — the part of the run covering it stopped before it
could report, so the host was neither confirmed fine nor seen to fail. A run that
ends this way is worth looking at even when nothing is listed as failed. The e-mail
mentions these hosts only when there are any.

`hosts_excluded` sits outside that sum, because those hosts were never part of the
run: a schedule set to **exclude hosts in maintenance** leaves them out before it
starts, so `hosts` counts only the rest. Without the number the message would
describe a smaller run than the schedule's scope with nothing to explain the
difference. Like `hosts_no_result`, the e-mail mentions it only when it is not
zero.

`kind` is `run.finished`, `schedule.skipped`, `schedule.failed`, `digest.weekly`,
`alert.batch` or `test`. Only the sections that belong to the kind are present: `run`
for a finished run, `decision` (`outcome`, `reason`, `due_at`) for a skipped or failed
occurrence, `digest` for the weekly digest, and `alerts` for a batch of alerts an
alert route sent here. An `alerts` section carries `count` — how many alerts the batch
is about — and `items`, one entry per alert with its host, check, severity and what
happened. A very large batch lists only fifty alerts, those that closed first, then
the others in the order they happened; `count` is still the
full number, so a template can say how many were left out. The item of the warning for a
[client that stays away](/pulsix/user/alerting/#when-a-client-stays-away) also carries
`not_seen_since`, the time of the client's last contact. The item of a
[cluster alert](/pulsix/user/proxmox/#default-alerts) carries `cluster_id`;
its `host_id` is all zeros, its host name is the cluster's name, and its link
opens the cluster's page.

A **body template** shapes the body for a receiver that expects its own format, such
as a chat tool. It is plain text with placeholders drawn from this list:

| Placeholder | Present for | Value |
|---|---|---|
| `event.kind` | every message | `run.finished`, `schedule.skipped`, `schedule.failed`, `digest.weekly`, `alert.batch`, `run_request.waiting`, `run_request.closed` or `test` |
| `event.at` | every message | when the message was created |
| `event.url` | every message that links back into Pulsix | that link |
| `org.id`, `org.slug`, `org.name` | every message | the organization the message is about |
| `schedule.id`, `schedule.name` | a schedule-triggered message | the schedule |
| `template.id`, `template.name` | a schedule-triggered message | the job template it ran |
| `run.id` | a finished run | the run |
| `run.result` | a finished run | `succeeded`, `failed` or `cancelled` |
| `run.trigger` | a finished run | how it started: `schedule`, `webhook` or `manual` |
| `trigger.id`, `trigger.name` | a finished webhook run | the webhook trigger that started it |
| `run.url` | a finished run | the link to it |
| `run.hosts`, `run.hosts_ok`, `run.hosts_changed`, `run.hosts_failed`, `run.hosts_no_result` | a finished run | host counts |
| `run.hosts_excluded` | a finished run | how many hosts a maintenance window kept out of the run |
| `run.started_at`, `run.finished_at`, `run.duration_seconds` | a finished run | timing |
| `decision.outcome` | a skipped or failed occurrence | why no run started |
| `decision.reason` | a skipped or failed occurrence | detail, when there is one |
| `decision.due_at` | a skipped or failed occurrence | when it was due |
| `digest.from`, `digest.to`, `digest.timezone` | the weekly digest | when the digest's period starts and ends, and the time zone it is counted in |
| `digest.period` | the weekly digest | the same period, formatted for reading (e.g. "15 Sep – 21 Sep 2026") |
| `digest.schedules_note` | the weekly digest | "+N schedules without activity" when the organization has more schedules than a digest lists, otherwise empty |
| `alerts.count` | a batch of alerts | how many alerts the batch is about, before any shortening of the list |
| `alerts.items` | a batch of alerts | the alerts themselves — one readable line each, or the full structured list with `\| json` |
| `alerts.items_note` | a batch of alerts | "… and N more" when the batch lists fewer alerts than it counts, otherwise empty |
| `request.id`, `request.kind`, `request.status` | a run request message | the request, what it asks for and where it stands |
| `request.requested_by`, `request.via_token` | a run request message | who asked, and the assistant token it came through |
| `request.hosts` | a run request message | how many hosts the run would be given, when known |
| `request.expires_at` | a run request message | when the request expires unanswered |
| `request.decided_by` | a closed run request | who approved or rejected it, empty when it expired |

Every placeholder that is a point in time is written in the usual machine-readable
form, so a receiver can parse it directly. Times that belong to a particular
organization — the weekly digest's `from` and `to` — are written with that
organization's own offset, so the date you read off them is the same date
`digest.period` names. Times that belong to no particular place, such as a run's
start and finish, are written in UTC.

A bare placeholder such as `{{ schedule.name }}` inserts the value escaped for use
inside a JSON string — in a body that is not itself JSON, quotes and line breaks in
the value appear as escape sequences (`\"`, `\n`) rather than literal characters.
`{{ run.result | json }}` instead inserts a complete JSON value: a quoted string, a
number or `null`. A placeholder a message kind does not carry renders empty (or
`null` with `| json`), so one template works for every kind:

```text
{"text": "Pulsix {{ event.kind }}: {{ schedule.name }} {{ run.result }}", "failed": {{ run.hosts_failed | json }}}
```

The body template is not secret: do not put credentials in it — use a header (sealed) instead.

Pulsix checks a template when you save the channel. A misspelled field is refused
right away, not with the first real message.

### The reason of an alert

An alert message names the reason after the check, when the alert has one: the failure
reason of a down check or the failed assertion with the value seen (see [The reason on an
alert](/pulsix/user/alerting/#the-reason-on-an-alert)). It appears in the text of e-mail
and chat messages. In a webhook body each entry of `alerts.items` carries it as the field
`detail`, left out when there is none; `alerts.items | json` includes it and the
readable line of `alerts.items` shows it after the check. An escalation message carries
the alert's latest reason. The reason is the one taken when the alert opened or last
changed severity, not refreshed in between.

An alert from a [rule on a single probing
point](/pulsix/user/rules-and-states/#rules-on-single-probing-points) names its location
the same way ("from <host>", "from the Pulsix server"); its entry in `alerts.items`
carries `vantage` and `vantage_name`, left out for every other alert.

### Headers and signature

Every request carries:

| Header | Content |
|---|---|
| `X-Pulsix-Event` | the message kind, for example `run.finished` |
| `X-Pulsix-Delivery` | an id that stays the same when the message is sent again |
| `X-Pulsix-Timestamp` | when the request was made (Unix seconds) |
| `X-Pulsix-Signature-256` | with signing enabled: `sha256=` and the hex HMAC-SHA256 of `<timestamp>.<body>` with the channel's signing secret |

To verify a request, compute the HMAC over the timestamp header, a dot and the raw
body, compare it in constant time, and refuse timestamps older than a few minutes.
Your own headers (for example `Authorization`) are added to every request; the
`X-Pulsix-*` names and transport headers such as `Host` cannot be set.

## Channel actions

Each channel row has a **⋯** menu with *Deliveries*, *Send test*, *Edit* and *Delete…*.
Operators can open the deliveries; sending a test, editing and deleting are for admins.

## Send test

*Send test* in the channel's **⋯** menu sends an example message through the channel
right away and shows the receiver's answer; the item reads *Sending test…* until the
answer is in. The attempt appears in the channel's delivery log like any other
message.

## Delivery and the delivery log

Messages are queued and sent within seconds. If a receiver is unreachable or answers
with a server error, `408` or `429`, Pulsix tries again after 30 seconds, 2 minutes,
8 minutes, 32 minutes and about 2 hours, and then gives up: six attempts in total.
Messages that cannot succeed are not retried: other `4xx` answers, redirects, an
address Pulsix refuses to contact, and a disabled channel.

A message can arrive twice in rare cases, for example when a manager restarts while
a receiver was accepting it. Receivers that must not act twice should ignore a
repeated `X-Pulsix-Delivery` id.

*Deliveries* in a channel's **⋯** menu shows its newest deliveries: what was sent, whether it was sent,
how often it was tried, and the last error. Each channel keeps its newest 500
finished deliveries.

*Show message* on a delivery opens the event the message was built from — the same
values a [custom webhook body](#webhook-body) would have been filled with, whatever
the channel finally sent. Operators and above can read it.

*Send again* puts a delivery that gave up back in the queue with a fresh set of
attempts, for when the receiver was down and is back. It is offered only on a
delivery that failed: one still being tried is already on its way, and one that
arrived would reach the receiver twice. For an e-mail delivery that only some
recipients received, sending it again goes to the ones still missing it, not to
everyone. Admins can do this, and it is recorded in the activity log.

For which addresses Pulsix contacts at all, see [Security → Outgoing notifications](/pulsix/admin/security/#outgoing-notifications).

## Schedule notifications

Each schedule decides which channels hear about its runs, in the *Notifications*
part of the schedule's panel: a row per channel, a column per event.

| Event | When |
|---|---|
| **on failure** | a run failed, errored or was cancelled — or the schedule could not start its run at all |
| **on change** | at least one host reported a change |
| **on success** | a run succeeded |
| **skipped / missed** | the schedule skipped a run (a run was still active, or a maintenance window) or missed it (Pulsix was down) |

A run that belongs to several events — it failed *and* changed hosts — sends **one**
message per channel, listing every event it matched. A run that spans several zones
is still one run: its message is sent once, when the last zone has finished, with the
counts of all zones together.

Messages carry the schedule and template names, the result, the host counts
(targeted, ok, changed, failed), the duration and a link to the run — never run
output, variables or secrets. *Run now* runs are reported like scheduled ones.

[Follow-up runs](/pulsix/user/playbooks-and-jobs/#follow-up-runs) of a scheduled run
are reported under the same schedule's rules, with a line saying which run they
followed. A follow-up skipped for a maintenance window counts as *skipped*; one that
cannot start (its template was deleted, the chain looped or ran too deep, or Pulsix
gave up after several attempts) counts as a failure. A follow-up with no host in its
scope, or after a run that already reported its failure, sends nothing.

Operators (and above) edit a schedule's notifications; everyone who can see the
schedule sees them.

### Webhook and template runs

Runs a schedule did not start have notifications of their own, with the same events
*on failure*, *on change* and *on success*:

- **Webhook runs** — each webhook trigger that runs a template has *Notifications for
  this trigger's runs*. They cover the runs the trigger starts and their follow-ups.
  A trigger that syncs a repository has none.
- **Template runs** — each job template has a **Notifications** tab. Every channel row
  has **Applies to**:
  - **All runs** covers every run of the template: manual, scheduled, webhook and
    follow-up runs.
  - **Manual runs only** covers runs started by hand, runs started by an approved run
    request, *Retry failed* runs, and the follow-ups of runs started by hand or by a
    request.

  A rule you add starts on *All runs*. Rules that existed before this option came in
  stay on *Manual runs only*, so nothing gets noisier without you changing it.

Below the rules, the tab lists, read-only, the organization's run rules that also
apply (see [Organization run rules](#organization-run-rules)). Members who may see
notification channels can read them.

A *Retry failed* run itself follows the template, but its follow-ups keep the
notifications of the run it retried — the trigger's for a webhook run, the schedule's
for a scheduled one. Dry runs notify nobody.

Changing these notifications needs the right to change the trigger or template and to
see notification channels (operators and above); viewers see them as text.

### Organization run rules

*Settings → Notifications* has a **Run rules** card. Its rules apply to every run of a
job template in the organization, on *failure*, *change* or *success*, in addition to
the template, schedule and trigger notifications. System jobs and repository syncs
have no template and are not covered. A typical use is one rule that sends every
failed run to your ops channel, so you hear about a failed cron or webhook run without
setting anything up per schedule. Administrators who may edit channels change them.

### Rules add up

A finished run notifies, together:

- its schedule's or its trigger's rules, as before,
- its template's *All runs* rules (for a follow-up, those of the follow-up's own
  template), and
- the organization's run rules.

Each channel gets **at most one message per run**, however many of these name it, and
the message lists every event the run matched. A run that has no schedule or trigger
(a follow-up of a run the system started, say) is still reported through the other two.
Dry runs notify nobody.

## Alert routes

An **alert route**, managed under *Settings → Alerting → Alert routes*, says which channels
hear about which [alerts](/pulsix/user/alerting/). Each route picks:

- **What it applies to** — the whole organization, one monitoring group, one
  host, every [Proxmox VE cluster](/pulsix/user/proxmox/), or one cluster.
- **Which severities** it fires on — Warning, Critical or Unknown.
- **Which moments** in an alert's life it fires on — opened, worsened or closed, or
  something a person did to it (acknowledged, acknowledgement voided, snoozed,
  unsnoozed).
- **Which channels** hear about it — either a fixed list, or an on-call rotation
  that picks the channel by the clock. The list names whichever of the two a route
  uses.

A route is matched against the alert's severity at the moment it hears about it.
The exceptions are the closing and acknowledgements: a route that has already told
somebody about an alert also tells them when it closes, when somebody acknowledges it,
and when an acknowledgement is voided, as long as the route fires on that moment, even
if the alert calmed down to a severity the route does not fire on first. A
Critical-only route that reported an alert opening therefore always reports it
resolving, also when the alert dropped to Warning on its way back to normal, and the
person it paged learns that somebody else has taken the alert. Snoozing and
unsnoozing still follow the alert's current severity. Muting and delivery windows still
apply, but a resolve or an acknowledgement breaks through a window wherever the page
about the same alert did. A route that uses an on-call rotation sends it to whoever is on call when it goes
out.

Cluster alerts reach a route for the whole organization and a route for every
cluster or for that cluster. Host and monitoring-group routes do not reach
them, with two exceptions: a node's "node offline" alert also reaches the
routes of that node's host and groups, and on a standalone node the routes of
its host and groups also reach its guests' alerts.

A host's own page lists every route that currently covers it, together with what
each one fires on, so "why did nobody hear about this?" and "why did three
channels?" both have a visible answer right there — including the common answer,
which is that a route does cover the host but only fires on a severity or a moment
this alert never reached.

### A route that reaches nobody says so

A route needs somewhere to deliver — a channel or an on-call rotation — and Pulsix
refuses to create one without. But deleting a channel does not delete the routes
that pointed at it: they survive, with one destination fewer. A route whose last
channel is gone is still listed — in *Settings → Alerting → Alert routes* and on the host page
— and marked **Reaches nobody**, because a route that quietly stopped telling
anyone is the one kind of breakage nobody would otherwise notice. A route that
delivers through an on-call rotation is marked the same way once that rotation has
no channel left to hand over to.

### Routes add up

A host can be covered by more than one route at the same time — its own, its
monitoring group's, and the whole organization's — and every matching route
contributes its channels. There is no single route that wins or overrides the
others: if an organization-wide route sends critical alerts to one channel and a
route for the host's own monitoring group (or for a group above it) sends the same alert to a second channel,
both channels hear about it.

A channel reached by more than one matching route for the same alert still only
hears about it once. Pulsix combines every matching route's channels before
sending, so pointing two routes at the same channel never produces two messages
for the same thing.

### One message, not one per alert

Rather than a message the instant each alert fires, Pulsix briefly collects what
happened and sends **one** message per channel listing everything that matched
during that short window. A moment when several alerts open together — a host
losing its network, say, taking several checks down with it — reaches a channel as
one message naming all of them, not a flood of separate ones.

### Muting still applies

An alert route never works around [muting](/pulsix/user/alerting/#muting-snooze-and-silence):
nothing is sent for an alert while it is snoozed, or while its host is covered by a
silence or a maintenance window, or is a [host from Terraform](/pulsix/user/terraform/hosts/#while-an-apply-runs)
whose workspace is applying a plan that deletes or replaces something. If the alert is still open once that mute ends, it
is reported then — delayed until there is someone to usefully tell, not lost.

### Delivery windows

A route can also be limited to a **delivery window** — the hours and days it is
allowed to send at all, for example business hours only, or every night from 22:00
to 07:00. An alert that matches the route outside its window is not dropped: it
waits, and is sent the moment the window next opens, as long as the alert is still
open by then.

A route can name certain severities that are let through **even outside the
window** — Critical, say, while Warning still waits. Muting still comes first,
though: a silence or a maintenance window silences a route completely, including a
severity it would otherwise let through. A maintenance window is a promise that
nothing arrives during it, not a request that most things don't.

Because a host can be covered by more than one route, a window only holds back the
route it belongs to. What Pulsix remembers is whether an alert has been reported at
all, not which route reported it — so once *any* matching route has told its
channel about an alert, a different route whose own window opens later does not
also tell its channel about that same alert. A route with a window only ever
catches up on an alert that nothing has delivered yet. In practice this means a
round-the-clock route and an hours-limited route covering the same alerts are not
fully independent: whatever the round-the-clock route has already sent, the
hours-limited route will not repeat once its own window opens.

### On-call rotations

Instead of — or alongside — a fixed list of channels, a route can draw its channel
from an **on-call rotation**: an ordered list of channels that hands over to the
next one after a set number of days, starting from a date and time you choose. The
rotation page shows who is on call now and over the coming weeks.

Which channel is on call is worked out at the moment a message is actually about to
be sent, not at the moment the alert first appeared. An alert raised just before a
handover, and held by a closed delivery window, reaches whoever is on call once the
window opens and the message goes out — not whoever was on call when the alert
first opened.

A **stand-in** covers a chosen span with a different channel than the rotation
would otherwise pick, for a planned swap without changing the rotation itself. If
two stand-ins ever overlap the same moment, the one that starts later wins.

A rotation that currently cannot name any channel at all — every channel removed
from it, for example — behaves like a route with no channels: Pulsix marks it
**Reaches nobody**, the same as [a route whose last fixed channel was
deleted](#a-route-that-reaches-nobody-says-so), rather than sending nothing
silently.

### Escalation chains

A route's channels, and any on-call rotation it draws from, are only the *first*
word. Beyond that, a route can carry an **escalation ladder**: one or more further
**steps**, each naming its own channel or on-call rotation and a **delay** — how
long to wait before trying it.

That delay is counted from one place only: the moment the **previous step actually
went out**, not from when the alert first opened. A route held back by a closed
delivery window, or paused by a mute, does not have its later steps catch up all at
once the moment it resumes — each step still gets its own full wait, counted from
whenever it actually becomes the next one due. A chain that has gone quiet for a
while never arrives as a sudden burst of messages once it resumes.

Each step fires once. Earlier steps are not told again when a later one fires — they
already said their piece at their own moment — and a step that has already fired
never fires a second time, however the alert moves afterwards. The exception is the
end of the story: when the alert closes, is acknowledged, or its acknowledgement is
voided, every step that fired hears about it too, through the channels the step names
at that moment, together with the route's own channels. A channel that is both the
route's and a step's gets the message once. Steps are counted by position: if the ladder
was edited while the alert was open, the steps now at the positions that fired hear
about it, and a position the ladder no longer has reaches nobody.

Once a step has actually reached somebody, these closing messages — resolved,
acknowledged, acknowledgement voided — go out **at once, even outside the route's
delivery window**: whoever was woken also hears the all-clear. A step whose recipients
were all gone when it fired (a deleted channel, a rotation with nobody on call) does not
count. A route whose steps never reached anybody still waits for its window, and if the
alert closes before then, the held message is dropped. A silence or a maintenance
window still holds these messages back.

#### What stops a chain, and what only pauses it

A chain stops for good — nothing more is ever sent for it — once the alert is
**acknowledged** or **closes**.

Everything else that interrupts a chain only **pauses** it, and it picks back up
once the interruption ends — but not every pause costs the same wait:

- The alert is [muted](/pulsix/user/alerting/#muting-snooze-and-silence) — snoozed,
  covered by a silence, inside a maintenance window, or muted while its host's Terraform
  workspace applies. This is real silence: nobody
  was told anything while it lasted. The next step gets its full delay again once
  the mute actually ends, counted from that moment, not from wherever the clock
  would otherwise have reached. This holds for short windows too, even one that
  opened and closed within a minute. A recurring silence or maintenance window that
  comes back more often than a step's delay therefore holds that step for as long as
  it keeps recurring. A window entered afterwards with times in the past does not
  hold a step back: only time a window actually covered counts.
- The alert's severity moves outside what the route fires on, and later moves back
  in; or the route itself is turned off, and later turned back on (the same also
  holds for a route that is edited in any other way while a chain is running on
  it). Neither of these is silence in the same way a mute is: other routes may well
  have kept talking the whole time, and turning a route back on — or editing it —
  is very often done precisely *because* nobody has answered yet. The next step is
  due as soon as its normal wait has already passed by the time the pause ends; it
  does not get a fresh wait just for having been paused.

One case is not treated as a pause at all: a severity that dips to something calmer
the route still fires on, and climbs straight back, was never actually quiet, so the
next step keeps the schedule it already had.

#### A voided acknowledgement has to be given again

An acknowledgement only covers the severity it was given at, and anything calmer
(see [Acknowledging](/pulsix/user/alerting/#acknowledging)). If the alert then gets
*worse*, the acknowledgement stops counting — and that is permanent: even if the
alert later calms back down to, or below, the severity it was acknowledged at, it
still needs to be acknowledged again. This is what lets an escalation chain keep
climbing after a worse severity, instead of a stale nod from before the alert got
worse quietly covering what came after it.

## Weekly digest

The weekly digest summarizes the organization's schedules once a week: for every
schedule, how many runs it started, how many failed (including occurrences that
could not start) and how many were skipped or missed, plus the five slowest runs of
the past seven days with links. Set it up at the bottom of *Settings →
Alerting → Notifications*: the day, the time and time zone, and the channels it goes to.

In very large organizations the digest lists the 200 most relevant schedules —
those with runs in the week first, most runs first — and the message ends with
a note of how many others had no activity.

If Pulsix was down at the digest's time, it sends the digest when it is back, as
long as that is within a day; a digest more than a day late is skipped, and the next
one follows on schedule. Admins change the digest; operators see it.

Each alert route's row menu has *Enable* or *Disable* next to *Edit* and *Delete*.

## Terraform workspace notices

Personal notifications gain three events that a member can switch per channel in the notification matrix: "Terraform plan waits for an apply" ("A plan of a Terraform workspace that no automatic apply took, for example because it deletes something.") and "Automatic apply corrected drift" ("An automatic apply put a workspace back to what its repository says.") and "Terraform run failed" ("A plan or an apply of a Terraform workspace failed."). The second is off by default. Channels of the organization gain the events `workspace.apply_waiting`, `workspace.drift` and `workspace.run_failed`, chosen per workspace on its Notifications card, with the placeholders `workspace.*` and `plan.*`, a plan section in a webhook body and `run.trigger` value `auto_apply`; the finished event of a Terraform run carries `run.kind` (`plan` or `apply`).
Terraform runs send no generic "run failed" notice; see [Automation](/pulsix/user/terraform/automation/).
A workspace notice is mailed or pushed only while the member still may act on some workspace: one whose role or grants no longer allow it gets the mail or push no more.

### Runs that wait for a Terraform workspace

Personal notifications gain two events that a member can switch per channel in the notification matrix: "Run waits for an apply" ("A run you started, asked for, approved, scheduled or set a webhook up for, or a follow-up of such a run, waits until a Terraform workspace has been planned and its changes applied.") and "Run did not start" ("A run you started, asked for, approved, scheduled or set a webhook up for, or a follow-up of such a run, ended without starting: a newer run replaced it, it was skipped, or it waited 24 h for an apply."). Both are on in the app by default and off for e-mail and push. They are sent for dry runs too.

The notification rules of a job template gain the category "not started", beside "on failure", "on change" and "on success": a run of the template that ended without starting, because a newer run replaced it, it was skipped while its workspace had unapplied changes, or it waited 24 h for an apply. The rule's choice of manual runs or every run applies. Dry runs send no channel message, and a run that waits is never told on a channel.

A schedule occurrence that a template skips while its workspace has unapplied changes is recorded as `skipped_not_in_sync` and reaches the schedule's "skipped / missed" rules. A webhook call it skips is answered skipped and logged as `skipped_not_in_sync` in the delivery log.

The workspace notice "Terraform plan waits for an apply" can name the reason "Ansible runs wait for this plan to be applied"; the channel event's `plan.stopped` is then `runs_waiting`.

See [Workspace as inventory](/pulsix/user/terraform/inventory/#what-a-person-is-told).

### Hosts removed from Terraform

Personal notifications gain the event "Hosts removed from Terraform" ("Hosts a Terraform state no longer lists: when they stop being monitored, and when they are deleted after the workspace's window."). It reaches the members who can see hosts, and is on in the app by default and off for e-mail and push. It comes once for each plan or apply whose listing marks hosts removed ("Hosts removed from Terraform: web-1, web-2") and once each time hosts are deleted after their window ("Hosts deleted after their removal from Terraform: web-1, web-2"). It names at most 20 hosts and counts the rest ("and 3 more"), and its link opens the host list. Notification channels have no such event. See [Hosts from Terraform](/pulsix/user/terraform/hosts/#when-a-host-leaves-the-state).

## Run requests

A [run request](/pulsix/user/assistant-access/#approve-a-run) waits until someone
approves it. So that nobody has to keep the app open for that, the **Run requests**
card next to the weekly digest announces every waiting request on the channels you
pick — any kind of channel works — and, optionally, on whoever an [on-call
rotation](#on-call-rotations) has on call. Each message names what is asked for, the
template, who asked and how many hosts it would touch, when it expires, and links to
the request's approval page. It never contains the request's reason or any values.

Once the request is approved, rejected or expires, a short follow-up goes to the same
channels, so a chat does not keep showing a request as waiting. On a paging service the
follow-up also closes the incident the announcement opened.

The card can carry a [delivery window](#delivery-windows) like an alert route's. A
request made while the window is shut is announced when it next opens; if it is decided
before then, the announcement is dropped and nothing is sent. A follow-up to a channel
that did get the announcement always goes out at once, even outside the window.

## Devices waiting for approval

A device that connects through a [rollout
link](/pulsix/user/agents/#rolling-out-to-windows-and-mac-clients-with-a-link) with
approval switched on waits on the *Agents* page until someone approves it. The **Devices
waiting for approval** card announces this on the channels you pick, and optionally on
whoever an [on-call rotation](#on-call-rotations) has on call, so nobody has to keep the
page open.

Devices are counted into one message ("3 devices wait") with a link to the waiting
list. The first message goes out at once. While devices keep waiting, a further message
follows at most every 15 minutes. When the list is empty again, a short message says
so, so a chat does not keep showing devices as waiting. No device or person names are
sent.

The card can carry a [delivery window](#delivery-windows) like an alert route's. When you
save the setting for the first time, devices that already wait are announced.

## Who may do what

**Operators** see the channels and their delivery logs, pick channels for their
schedules, and see alert routes and on-call rotations. **Admins** add, edit, test and
delete channels, and add, edit, enable, disable and delete alert routes and on-call
rotations — a route or a rotation decides where alert data leaves the organization,
which carries the same weight as the channel itself. The same goes for the run request
notifications: operators see the setting, admins change it. Organization run rules are
the same: operators read them, admins change them.
