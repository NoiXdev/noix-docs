---
title: API
description: Authentication, conventions and the built-in explorer for the Pulsix REST API.
sidebar:
  order: 4
---

Everything the interface does is available through the REST API; the interface itself
uses nothing else.

## Explorer

`https://<your pulsix>/api/explorer` shows every endpoint with schemas and lets you
try requests with your session or a token. The machine-readable description is at
`/api/openapi.json`.

## Authentication

- Browser sessions use a cookie; API clients send `Authorization: Bearer <token>`.
- Tokens are created under *Settings → Organization → API tokens* and are bound to one
  organization and a maximum role. A token can never do more than the user who
  created it.
- Creating API tokens, creating worker and agent enrollment tokens, inviting members,
  changing a member's role and removing a member need a signed-in browser session; a
  token gets `403` there, whatever its role. Listing and withdrawing enrollment tokens
  work with an API token.
- Changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) sent by a browser from a page
  on another origin are refused with `403`, even if that page shares your domain.
  Requests from scripts and other non-browser clients are not affected.

## Conventions

- Base path `/api/v1`, JSON bodies, UTC timestamps in RFC 3339.
- Organization-scoped resources live under `/api/v1/orgs/{slug}/…`.
- Lists use cursor pagination: `?limit=50&cursor=…`, responses carry `next_cursor`.
- Errors are `application/problem+json` with `status`, `title`, `detail` and, for
  validation errors, an `errors` array with field locations.
- Config objects support `If-Match` with the `ETag` returned on read, so concurrent
  edits do not overwrite each other.
- Live data (job logs, alert feed, host states) is available as server-sent events
  under `/api/v1/orgs/{slug}/events`.

## Members and invitations

Member management lives under `/api/v1/orgs/{slug}/members` and `/invites`. Owners and
admins can use it; inviting, changing a role and removing a member also need a
signed-in browser session (a token gets `403`).

| Method | Path | Success |
|---|---|---|
| GET | `/members` | 200 `{members: [...]}` |
| PATCH | `/members/{userId}` `{role}` | 200 `{}` |
| DELETE | `/members/{userId}` | 200 `{}` |
| POST | `/invites` `{email, role}` | 201 `{email, role, expires_at, mail_sent, accept_url?}` |
| GET | `/invites` | 200 `{invites: [...]}` — pending invitations that can still be accepted, newest first, each with `id`, `email`, `role`, `invited_by_name`, `expires_at` |
| DELETE | `/invites/{id}` | 200 `{}` — revokes a pending invitation; its link stops working. 404 when there is none |

An invitation also stops working once the person who sent it can no longer manage
members of the organization.

## Schedules

Job templates can run on a timetable through `/api/v1/orgs/{slug}/schedules`. Viewers can
read schedules and their run history; operators (and above) create, edit, pause, resume or
delete a schedule. Running one now additionally needs permission to run jobs, the same as
triggering a template manually.

| Method | Path | Success |
|---|---|---|
| GET | `/schedules?template_id=` | 200 `{schedules: [...]}` |
| POST | `/schedules` | 201 `{schedule}` + `ETag` |
| POST | `/schedules/preview` | 200 `{cron, description, next}` — the next five occurrences of a timetable you are still editing |
| POST | `/schedules/pause-all` | 200 `{paused: n}` |
| GET | `/schedules/{id}` | 200 `{schedule}` + `ETag` |
| PUT | `/schedules/{id}` | 200 + `ETag` — requires `If-Match` with the `ETag` you last read |
| DELETE | `/schedules/{id}` | 200 `{}` |
| POST | `/schedules/{id}/pause` | 200 `{schedule}` |
| POST | `/schedules/{id}/resume` | 200 `{schedule}` |
| POST | `/schedules/{id}/run` | 202 `{jobs: [...]}` — runs it once, right now, outside its timetable |
| GET | `/schedules/{id}/runs?limit=` | 200 `{runs: [...]}` — most recent first, `limit` 1–100 (default 50) |

Secret override values never come back in a response; they read as `{"$secret": "set"}`.

A schedule's notifications are a sub-resource: `GET` and `PUT`
`/schedules/{id}/notifications` read and replace
`{rules: [{on: "failure" | "change" | "success" | "skipped", channels: [ids]}]}`.
The response names each channel (`{id, name, kind}`). Reading needs the right to see
schedules, replacing them the right to edit schedules.

`GET /api/v1/orgs/{slug}/calendar?from=…&to=…` (RFC 3339 times, at most six weeks
apart) returns `{entries, maintenance, truncated}`. Each entry is one occurrence of a
schedule: `state` is `planned` for one still ahead, otherwise the recorded outcome
(`triggered`, `skipped_overlap`, `skipped_maintenance`, `missed`, `failed`); a
triggered one carries `job_id` (its run) and `job_status`. `maintenance` lists every
window's stretches in the range. `truncated` is true when the answer is incomplete —
because a very frequent schedule's occurrences were cut, or a very frequent
maintenance window's stretches were.

The runs list `GET /api/v1/orgs/{slug}/jobs` also filters by `trigger` (`manual`,
`schedule`, `webhook`, `system`) and by `trigger_ref`, the id of the schedule or
webhook trigger that started the runs.

## Notification channels

Channels live under `/api/v1/orgs/{slug}/notification-channels`. Operators can read
them and their delivery log; admins create, edit, test and delete them.

| Method | Path | Success |
|---|---|---|
| GET | `/notification-channels` | 200 `{channels: [...], mail_available}` |
| POST | `/notification-channels` | 201 `{channel}` + `ETag` |
| GET | `/notification-channels/{id}` | 200 `{channel}` + `ETag` |
| PUT | `/notification-channels/{id}` | 200 + `ETag` — requires `If-Match` |
| DELETE | `/notification-channels/{id}` | 200 `{}` |
| POST | `/notification-channels/{id}/test` | 200 `{delivery}` — `status` is `sent` or `failed` with `last_error` |
| GET | `/notification-channels/{id}/deliveries?limit=` | 200 `{deliveries: [...]}` — newest first, `limit` 1–100 |

A webhook's `url`, header `value`s and `signing_secret` are write-only: responses show
the URL as scheme and host and header names only; leaving them out of a `PUT` keeps
the stored values. Creating an e-mail channel on an instance without outgoing mail
answers `409`.

`GET` and `PUT` `/api/v1/orgs/{slug}/notification-digest` read and replace the weekly
digest: `{enabled, weekday: "mon" … "sun", time: "HH:MM", timezone, channels: [ids]}`.
The response adds each channel's name and `next_run_at`. An enabled digest needs at
least one channel. Operators can read it; admins change it.

## Maintenance windows

Windows live under `/api/v1/orgs/{slug}/maintenance-windows`. Everyone can read
them; operators (and above) change them.

| Method | Path | Success |
|---|---|---|
| GET | `/maintenance-windows` | 200 `{windows: [...]}` — each with `active_now` |
| POST | `/maintenance-windows` | 201 `{window}` + `ETag` |
| GET | `/maintenance-windows/{id}` | 200 `{window}` + `ETag` |
| PUT | `/maintenance-windows/{id}` | 200 + `ETag` — requires `If-Match` |
| DELETE | `/maintenance-windows/{id}` | 200 `{}` |

A body names `target_kind` (`host`, `inventory_group`, `org`) and, except for `org`, a
`target_id`, then either `starts_at` and `ends_at`, or `cron`, `duration` (for example
`"90m"`) and `timezone`.

## Workers

The Workers page is backed by `/api/v1/orgs/{slug}/workers` and
`/api/v1/orgs/{slug}/worker-enrollments`. Workers are infrastructure: only owners and
admins can see or change them. Creating an enrollment needs a signed-in browser
session; an API token gets `403`.

| Method | Path | Success |
|---|---|---|
| GET | `/workers` | 200 `{workers: [...]}` — each with `status` (`online` when seen within the last two minutes, `offline`, or `revoked`), its zone, the expiry of its current certificate and the job it is running right now |
| POST | `/workers/{id}/revoke` | 200 `{worker, streams_closed, jobs_requeued, jobs_ended}` |
| DELETE | `/workers/{id}` | 200 `{}` — only a revoked worker can be deleted; an active one answers 409 |
| GET | `/worker-enrollments` | 200 `{enrollments: [...]}` — pending tokens only (not yet used, not expired) |
| POST | `/worker-enrollments` `{zone_id, name}` | 201 `{enrollment, token, docker_snippet, compose_snippet, compose_up_command}` |
| DELETE | `/worker-enrollments/{id}` | 200 `{}` — withdraws a token before it is used |

The token is valid for one hour and one enrollment, and it is shown **once**, in the
response that creates it (and inside the docker snippet and the start command
`compose_up_command` next to it; the compose snippet names the token's variable but
does not contain it). It never appears in the list of pending enrollments or in the activity feed. Creating an
enrollment answers 409 while the manager does not accept worker connections
(`PULSIX_GRPC_LISTEN` is not set).

Revoking takes effect at once; see [Security](/pulsix/admin/security/#revoking-a-worker).

## Webhook endpoints

A trigger created under a job template's or a repository's *Triggers* panel gives you a
URL that starts a run — or, for a repository, a sync — the moment your source sends a
request to it:

- `POST /api/v1/hooks/jobs/{id}` — runs a job template.
- `POST /api/v1/hooks/repos/{id}` — syncs a git repository.

Neither needs a login. Instead, every request is authenticated with the secret shown once
when the trigger is created or its secret is rotated — never put it in the URL's query
string, only in the header your source signs the request with. Which header, and how,
depends on the trigger's preset:

| Preset | Header | Credential |
|---|---|---|
| Pulsix | `X-Pulsix-Signature-256` | `sha256=<hex HMAC-SHA256 of the body>` |
| GitHub | `X-Hub-Signature-256` | `sha256=<hex HMAC-SHA256 of the body>` |
| Gitea | `X-Gitea-Signature` | `<hex HMAC-SHA256 of the body>` |
| GitLab | `X-Gitlab-Token` | the secret itself |
| Bearer token | `Authorization` | `Bearer <secret>` |

A trigger can also require a timestamp header (Pulsix preset only); when it does, the
signature covers `<timestamp>.<body>` instead of the body alone, and a request more than
five minutes off the current time is refused — this closes the window for someone to
replay a captured request later.

Only a JSON body is read for its mapped values (job template triggers can map fields of
the payload onto extra vars and the run's limit); a request body over 1&nbsp;MiB is
refused outright, and the raw body itself is never stored or shown anywhere.

| Response | Meaning |
|---|---|
| 202 `{"run_id": "…"}` | A run was started; `run_id` is its first job. |
| 202 `{"status": "skipped"}` | The trigger's "while active" setting is *skip*, and a run was already in progress. |
| 404 | The trigger does not exist, is disabled, the request came from an address outside its allowlist, or the signature did not check out. These all look identical on purpose — a 404 never tells you which one it was. |
| 429 | The trigger's own rate limit was reached; retry after the given `Retry-After` seconds. |
| 422 | The body could not be mapped onto the template's fields. |
| 409 | The run could not be started right now (for example, the template's scope resolves to no host). |
| 413 | The body was over 1&nbsp;MiB. |

## Example

```bash
curl -H "Authorization: Bearer pxt_…" \
  "https://pulsix.example.com/api/v1/orgs/acme/hosts?managed=true&limit=20"
```
