---
title: Notifications
description: E-mail and webhook channels, what Pulsix sends through them, and the delivery log
sidebar:
  order: 4.7
---

A *channel* is where Pulsix sends a message: an e-mail list or any HTTP endpoint
that accepts a webhook. Channels are shared by the whole organization and managed
under *Settings → Notifications*. Schedules decide what goes to which channel (see
[Schedule notifications](#schedule-notifications)).

## Channels

| Kind | What it sends |
|---|---|
| **E-mail** | One plain-text message to every recipient of the channel (up to 20 addresses), through the instance's outgoing mail settings. |
| **Webhook** | An HTTP `POST` (or `PUT`) to a URL of your choice, with your own headers and an optional signature. |

E-mail channels need the instance's outgoing mail settings. Without them the e-mail
kind cannot be chosen, and the page says so. An instance administrator sets them up
under *Settings → Outgoing mail*.

A webhook's URL, its header values and its signing secret are stored encrypted and
are never shown again. The channel list shows only the URL's scheme and host. When
you edit a channel, leave these fields empty to keep what is stored.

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
    "hosts_changed": 9, "hosts_failed": 1,
    "started_at": "…", "finished_at": "…", "duration_seconds": 252
  },
  "url": "https://pulsix.example.com/o/acme/runs/…"
}
```

`kind` is `run.finished`, `schedule.skipped`, `schedule.failed`, `digest.weekly` or
`test`. Only the sections that belong to the kind are present: `run` for a finished
run, `decision` (`outcome`, `reason`, `due_at`) for a skipped or failed occurrence,
and `digest` for the weekly digest.

A **body template** shapes the body for a receiver that expects its own format, such
as a chat tool. It is plain text with placeholders drawn from this list:

| Placeholder | Present for | Value |
|---|---|---|
| `event.kind` | every message | `run.finished`, `schedule.skipped`, `schedule.failed`, `digest.weekly` or `test` |
| `event.at` | every message | when the message was created |
| `event.url` | every message that links back into Pulsix | that link |
| `org.id`, `org.slug`, `org.name` | every message | the organization the message is about |
| `schedule.id`, `schedule.name` | a schedule-triggered message | the schedule |
| `template.id`, `template.name` | a schedule-triggered message | the job template it ran |
| `run.id` | a finished run | the run |
| `run.result` | a finished run | `succeeded`, `failed` or `cancelled` |
| `run.url` | a finished run | the link to it |
| `run.hosts`, `run.hosts_ok`, `run.hosts_changed`, `run.hosts_failed` | a finished run | host counts |
| `run.started_at`, `run.finished_at`, `run.duration_seconds` | a finished run | timing |
| `decision.outcome` | a skipped or failed occurrence | why no run started |
| `decision.reason` | a skipped or failed occurrence | detail, when there is one |
| `decision.due_at` | a skipped or failed occurrence | when it was due |
| `digest.from`, `digest.to`, `digest.timezone` | the weekly digest | the digest's period, its bounds and time zone |
| `digest.period` | the weekly digest | the same period, formatted for reading (e.g. "15 Sep – 21 Sep 2026") |
| `digest.schedules_note` | the weekly digest | "+N schedules without activity" when the organization has more schedules than a digest lists, otherwise empty |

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

## Send test

*Send test* sends an example message through the channel right away and shows the
receiver's answer. The attempt appears in the channel's delivery log like any other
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

*Log* on a channel shows its newest deliveries: what was sent, whether it was sent,
how often it was tried, and the last error. Each channel keeps its newest 500
finished deliveries.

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

Operators (and above) edit a schedule's notifications; everyone who can see the
schedule sees them.

## Weekly digest

The weekly digest summarizes the organization's schedules once a week: for every
schedule, how many runs it started, how many failed (including occurrences that
could not start) and how many were skipped or missed, plus the five slowest runs of
the past seven days with links. Set it up at the bottom of *Settings →
Notifications*: the day, the time and time zone, and the channels it goes to.

In very large organizations the digest lists the 200 most relevant schedules —
those with runs in the week first, most runs first — and the message ends with
a note of how many others had no activity.

If Pulsix was down at the digest's time, it sends the digest when it is back, as
long as that is within a day; a digest more than a day late is skipped, and the next
one follows on schedule. Admins change the digest; operators see it.

## Who may do what

**Operators** see the channels and their delivery logs, and pick channels for their
schedules. **Admins** add, edit, test and delete channels.
