---
title: Webhook triggers
description: Start a job template run or a repository sync from an incoming webhook
sidebar:
  order: 4.6
---

A *trigger* is a secret-guarded URL that starts something the moment your Git host
(or any other sender) calls it: a job template run, or a repository sync. Open
*Triggers* from a job template's row action, or from a repository's row action, to
manage every trigger for that target.

## Creating a trigger

Creating a trigger gives you a URL to POST to and a secret. **The secret is shown
only once**, right after you create the trigger (and again after you rotate it) —
copy it into the sender's configuration immediately, because Pulsix never shows it
again.

## Senders

Each trigger authenticates with one of five presets, matching how the common Git
hosts sign their webhooks:

- **Pulsix signature** — a signed request meant for your own scripts and tools.
- **GitHub** — a signed request matching GitHub's webhook format. Set the payload
  URL, the secret, and set **content type to `application/json`** (GitHub's default
  form-encoded content type is not supported).
- **Gitea** — a signed request matching Gitea's webhook format.
- **GitLab token** — the token GitLab sends in its own header, no signing.
- **Bearer token** — a plain bearer token, for senders that support nothing else.

Each trigger's card has a *Sender setup* box with the exact fields to fill in on the
other side, plus a ready-to-run `curl` command for testing from a terminal.

## Replay protection

For a **Pulsix signature** trigger, you may add a timestamp header. When set, the
signature covers `<timestamp>.<request body>` instead of just the body, and a
request whose timestamp is more than **five minutes** away from the current time
(in either direction) is rejected — so a captured request cannot be replayed later,
even with a valid signature. The other presets sign requests the way your Git host
does and cannot add a timestamp to that signature, so this option is only offered
for the Pulsix signature preset.

## Allowed sources

Restrict a trigger to specific IP addresses or ranges (CIDR notation). Leave it
empty to accept a valid, correctly authenticated request from anywhere — the
signature or token is still required either way.

## Mapping the payload (job template triggers)

A job template trigger can pick values out of the incoming JSON body and feed them
into the run as extra variables, or as the run's host `limit`, using a small
JSONPath-style expression per field:

| Expression | Meaning |
|---|---|
| `$.ref` | a single value at the top level |
| `$.commits[*].id` | every matching value, as a list |
| `$.hosts[*]` | used as the `limit`: a comma-separated list of hosts |

A path that does not match anything in the payload simply leaves that variable
unset for the run — it does not fail the trigger. Fields marked *secret* on the
template, and the variables that control a connection's security (such as the SSH
port or host key checking), can never be filled from a webhook payload — mapping
one of those is refused when you save the trigger.

## Rate limit and concurrent runs

Each trigger has its own rate limit (calls per time window, 10 per minute by
default) — a burst beyond it is rejected until the window allows more. You also
choose what happens when a run of the target is already active: **queue** another
one, or **skip** this delivery.

## Testing a trigger

*Test call* sends a real request through the trigger, signed with its own secret,
from the trigger's card — no external sender required. It starts a real run (or
sync) exactly like a genuine delivery would, except the allowed-sources check is
skipped, and it always shows up in the delivery log with reason "test call".

## Delivery log

Every card keeps a log of its most recent deliveries — up to the newest 500 — each
with the time, source address, outcome and a short reason. Repeated rejections of
the same kind from a misconfigured sender are recorded at most once per minute, so
a flood of bad requests does not drown out everything else.

The endpoint itself answers plainly to whatever sent the request: `202` once a run
or sync has started, `429` when the rate limit is hit (with a `Retry-After`
header), `422` when the payload could not be mapped, `409` when the target cannot
run right now, and `404` for anything it does not recognize — including a wrong
secret, so a guess cannot distinguish "wrong secret" from "no such trigger".

## Rotating the secret

*Rotate secret* replaces a trigger's secret immediately; the old one stops working
the moment you do. As with creation, the new secret is shown exactly once — update
the sender's configuration right away.

## Repositories: sync on push

A repository trigger has no payload mapping (there is nothing to map) — it simply
starts a sync every time it is called, the same *content type: JSON* rule applies
for a GitHub sender, and everything else on this page (senders, replay protection,
allowed sources, rate limit, testing, the delivery log and rotation) works exactly
the same as for a job template trigger.

## Who may do what

Job template triggers follow the same permissions as the template itself: anyone
who can see it can see its triggers, and an **operator** (or higher) can create,
edit, rotate and delete them; a *test call* additionally requires being able to run
the template. Repository triggers follow the repository's own permissions the same
way.

Deleting a job template or a repository also deletes every trigger built on it,
along with its delivery history.
