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

Each trigger authenticates with one of six presets. Five match how the common Git
hosts sign their webhooks; **Custom** fits a sender with its own header names:

- **Pulsix signature** — a signed request meant for your own scripts and tools.
- **GitHub** — a signed request matching GitHub's webhook format. Set the payload
  URL, the secret, and set **content type to `application/json`** (GitHub's default
  form-encoded content type is not supported).
- **Gitea** — a signed request matching Gitea's webhook format.
- **GitLab token** — the token GitLab sends in its own header, no signing.
- **Bearer token** — a plain bearer token, for senders that support nothing else.
- **Custom** — a sender that signs like the Pulsix signature, or sends a token, but in
  a header of its own choosing. See [Custom senders](#custom-senders).

Each trigger's card has a *Sender setup* box with the exact fields to fill in on the
other side, plus a ready-to-run `curl` command for testing from a terminal.

## Replay protection

For a **Pulsix signature** trigger, you may add a timestamp header. When set, the
signature covers `<timestamp>.<request body>` instead of just the body, and a
request whose timestamp is more than **five minutes** away from the current time
(in either direction) is rejected — so a captured request cannot be replayed later,
even with a valid signature. The other presets sign requests the way your Git host
does and cannot add a timestamp to that signature, so this option is only offered
for the Pulsix signature preset and for a **Custom** sender that signs.

## Custom senders

A **Custom** trigger has these settings:

| Setting | What it is |
|---|---|
| **Authentication** | *HMAC signature* or *Token* |
| **Signature header** | the header the signature or token travels in. It cannot be `Host`, `Cookie`, `Content-Length`, `Content-Type`, `Transfer-Encoding`, `Connection`, `Forwarded`, `X-Forwarded-*`, `X-Real-IP`, or a header a proxy removes on the way (`Te`, `Trailer`, `Upgrade`, `Keep-Alive`, `Proxy-Authorization`, `Proxy-Connection`, `Proxy-Authenticate`); `Authorization` is allowed |
| **Signature prefix** | optional text before the value, such as `sha256=` or `Bearer ` — printable characters, at most 32, not starting with a space; compared without regard to case |
| **Replay protection header** | *HMAC signature* only, optional: a header with the call's Unix timestamp, different from the signature header |

With *HMAC signature*, the value after the prefix is the lowercase hexadecimal
SHA-256 HMAC of the raw request body, keyed with the trigger's secret — or of
`<timestamp>.<raw body>` when a replay protection header is set, in which case a
call more than five minutes off is refused. With *Token*, the value after the prefix
is the secret itself. Other hashes (SHA-1, SHA-512), base64 encoding and other signed
layouts (such as `t=…,v1=…` or `v0:<ts>:<body>`) are not supported.

For example, a sender that posts

```
POST https://<your Pulsix>/api/v1/hooks/jobs/<trigger id>
Content-Type: application/json
X-Hub-Timestamp: 1790431200
X-Hub-Signature-256: sha256=<hex HMAC-SHA256(secret, "<timestamp>.<raw body>")>

{"etag":"W/\"…\"","generatedAt":"2026-11-30T10:00:00.000Z"}
```

needs: preset *Custom*, authentication *HMAC signature*, signature header
`X-Hub-Signature-256`, prefix `sha256=`, replay protection header `X-Hub-Timestamp`.
The trigger card and an assistant's trigger request show these settings, for example
*Custom · HMAC signature · X-Hub-Signature-256 · prefix "sha256="*.

## Allowed sources

Restrict a trigger to specific IP addresses or ranges (CIDR notation). Leave it
empty to accept a valid, correctly authenticated request from anywhere — the
signature or token is still required either way.

If Pulsix sits behind a reverse proxy, the address it checks is the one the proxy
passes on — but only when the proxy is listed in `PULSIX_TRUSTED_PROXIES` (see
[Environment variables](/pulsix/admin/configuration/environment-variables/)).
Otherwise every delivery seems to come from the proxy itself: an allowlist never
matches a real sender, and the delivery log shows the proxy's address. The bundled
Docker Compose setup already trusts its own optional proxy; a proxy of your own has
to be added.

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

The same goes for any variable that holds a secret somewhere else the run takes
values from: a secret field of an inventory group that reaches one of the
template's hosts, a variable the playbook declares as secret, or a variable your
repository stores encrypted with Ansible Vault. A payload value would replace that
secret for the run, so mapping onto such a name is refused when you save the
trigger. Because a secret can be added later — a new inventory field, a playbook
change, a repository sync that finds an encrypted value — Pulsix checks again on
every delivery, and once more when a run that waited for a
[quiet moment](#waiting-for-a-quiet-moment) is due. A delivery refused this way
starts no run; the delivery log names the variable (never a value). Rename the
mapping's target to fix it.

### Payload values are plain text

A valid signature proves which system sent a delivery, not who wrote the values in
it: anyone who can push a branch or open a pull request chooses its name or title.
Pulsix therefore treats every mapped value as plain text. A branch named
`{{ lookup('pipe', 'id') }}` reaches your playbook as exactly those characters —
Ansible never evaluates template expressions or lookups that came from a payload,
including text inside the lists and objects of a mapped value. Your playbook's own
`{{ … }}` expressions work as usual; they just see the payload's text as data.

To keep that guarantee, a mapped value must meet two limits:

- It may nest at most **32 levels** of lists and objects (`{"a": ["x"]}` is two
  levels). Real payload fields are far shallower.
- It may not contain an object key that starts with `__ansible` (such as
  `__ansible_unsafe` or `__ansible_vault`), at any level — Ansible reserves those
  names for itself.

A delivery that breaks either limit is refused with `422` naming the mapped field,
and no run starts. No template, schedule or trigger may use a variable name that
starts with `__ansible` either, and saving a template whose variables contain such a
key in a form Ansible cannot read is refused outright, naming the variable — so the
mistake is caught where it is made rather than at the next run.

A mapped `limit` may only contain host and group names (letters, digits, `.`, `_`
and `-`) joined by `,` or `:`, with `!` to exclude, `&` to intersect and `*` as a
wildcard — for example `web*:!web-03` or `webservers:&staging`. Anything else, such
as a pattern starting with `@` (which would read a list of hosts from a file),
`~` regular expressions or `[0:2]` ranges, is refused with `422` naming the `limit`
field, and no run starts.

Limits and variable overrides you set yourself — on the template or on a
[schedule](/pulsix/user/schedules/) — are not restricted this way: they come from
people who can already change the playbook.

## Rate limit and concurrent runs

Each trigger has its own rate limit (calls per time window, 10 per minute by
default) — a burst beyond it is rejected until the window allows more. You also
choose what happens when a run of the target is already active: **queue** another
one, or **skip** this delivery.

## Waiting for a quiet moment

A system that sends the same notification several times in a row — ten pushes in five
minutes, say — does not have to start ten runs. Set **Wait for a quiet moment** (in
seconds, 5 to 3600; 0 turns it off): each delivery then joins a waiting run instead
of starting one, and the run starts once no further delivery has arrived for that
long. **Run at the latest after** (10 × the wait unless you set it) makes a steady
stream of deliveries still start a run regularly. The run gets the values of the
**last** delivery. If a run this trigger started is still active when the wait ends,
the collected run starts once that run has finished.

The delivery log shows such deliveries as *Collected* while they wait and *Collapsed
into run …* once the run started. The trigger shows the waiting run with its number of
deliveries and when it will start; **Run now** starts it at once and **Discard** drops
it. Turning the wait off while a run is waiting starts the waiting run at the next
check; a delivery that arrives first replaces it, so older values never run after
newer ones. With a wait set, **queue**/**skip** above no longer apply to that trigger. A test
call on such a trigger joins the waiting run like any delivery and replaces its values.
Through the API, an update that leaves out the wait keeps it, unlike the other
settings, which an update replaces.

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

The endpoint itself answers plainly to whatever sent the request:

- `202` when the delivery was accepted: with the started run's id, or with
  `{"status": "skipped"}` when the trigger is set to *skip* and a run of the target
  was still active — nothing new started then.
- `422` when the payload could not be mapped; the answer names the field, never its
  value.
- `429` when the trigger's rate limit is hit, with a `Retry-After` header.
- `409` when the target cannot run right now, for example because its scope has no
  hosts.
- `404` for every call Pulsix refuses without saying why: an unknown trigger, the
  wrong endpoint for it, a **disabled** trigger, a sender **outside the allowed
  sources**, and a wrong or missing signature or token. All of them look the same,
  so a guess cannot tell "wrong secret" or "not allowed from here" apart from "no
  such trigger". The delivery log on the card shows which one it was.

Refused calls from one address are also counted: after a few hundred of them in a
minute, further refused calls from that address answer `429` instead of `404` until
the minute is over. Deliveries with a valid signature or token are never held back
by this — only the trigger's own rate limit applies to them — so someone flooding
the endpoint with guesses cannot block your real sender, even when both reach
Pulsix through the same proxy.

## Retrying a triggered run

*Retry failed* on a run a webhook started repeats the **values the payload carried**
— the mapped variables and limit, judged by the same rules as the delivery — on the
hosts that failed, for **seven days** after the run failed. The run view says until
when. A retry of a retry does not extend that week. After it, once the trigger is
deleted, or for a run that set a secret field, the retry uses the template's own
limit and extra variables, and the run view says so. A retry is refused when a kept
value is no longer allowed — for example because the template has since made that
variable secret; to run with the template's own values, start the template directly.
To repeat a delivery after the week, send it again from the sender (most Git hosts
offer *Redeliver*), or use *Test call* with the same payload.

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

## Disabled for review after an assistant's change

When an assistant changes what a trigger would start — the job template's playbook,
hosts, limit, variables, credentials and the like, or the repository's address,
branch, subpath or credentials — the trigger is disabled in the same moment and shows
*Disabled: changed by an assistant, needs review* with a link to a review request.
Deliveries are refused until a person approves the review, which enables the trigger
again, or enables it directly. See [schedules](/pulsix/user/schedules/#paused-for-review-after-an-assistants-change)
for the full list of changes and how reviews work.

## Terraform workspaces

A schedule or webhook can target a Terraform workspace instead of a job template: the schedule "Plans workspace …", and a call to the webhook plans the workspace. They are listed on the workspace's Automation card. The Notifications section of a workspace schedule offers "on failure" (a plan it could not start, or a plan it started that failed) and "skipped / missed". A workspace schedule's "Run now" starts a plan and has no dry run. A webhook of a workspace skips pushes to other branches (`skipped_branch`); see [Automation](/pulsix/user/terraform/automation/).

A webhook of a job template that takes its hosts from a Terraform workspace:

- A run that waits for the workspace's apply counts as active. With "If a run is active" set to "skip", every call is skipped while a run waits; set it to "queue another run" so that each call replaces the waiting run under "Only the newest run waits".
- A call that the template skips while the workspace has unapplied changes is answered skipped and logged as `skipped_not_in_sync`. A collected run dropped for that reason says "The template skips runs while its Terraform workspace has unapplied changes; the collected run was dropped.", with the workspace and its plan linked.
- The payload mapping is checked against the secrets of the playbook and its repository, not against the values the state marks sensitive; a mapped variable with the name of such a variable replaces it for the run.

## Who may do what

Job template triggers follow the same permissions as the template itself: anyone
who can see it can see its triggers, and an **operator** (or higher) can create,
edit, rotate and delete them; a *test call* additionally requires being able to run
the template. Repository triggers follow the repository's own permissions the same
way.

Deleting a job template or a repository also deletes every trigger built on it,
along with its delivery history.
