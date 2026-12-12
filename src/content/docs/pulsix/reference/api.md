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

To open it from the web interface, use **API explorer** in the account menu at the
bottom of the sidebar, or the link on **Settings → API tokens**. It opens in a new tab.
Like the rest of Pulsix, it is only available once you are signed in with your second
factor.

## Authentication

- Browser sessions use a cookie; API clients send `Authorization: Bearer <token>`.
- Tokens are created under *Settings → Organization → API tokens* and are bound to one
  organization and a maximum role. A token can never do more than the user who
  created it.
- **Personal tokens** (`pxp_…`) belong to a person and are created under *Settings →
  API tokens* in your personal settings. Each has a grant per organization with a role
  cap; the token acts with the lower of the cap and the person's current role there, and
  works only in granted organizations (`403`, *token is scoped to another organization*,
  otherwise). An organization can turn personal tokens off (*personal tokens are turned
  off for this organization*), and an administrator's revocation blocks the person there
  until an administrator unblocks. Managing personal tokens needs a signed-in browser
  session.
- Creating API tokens, creating worker and agent enrollment tokens, inviting members,
  changing a member's role and removing a member need a signed-in browser session; a
  token gets `403` there, whatever its role. Listing and withdrawing enrollment tokens
  work with an API token.
- Tokens have a kind. An **API token** works at the REST API. An **assistant token**
  (`kind: "assistant"` with `areas`) works only at the assistant endpoint `/api/mcp`
  and gets `403` at the REST API; see [Assistant access](/pulsix/user/assistant-access/).
  `POST /orgs/{org}/tokens` takes `kind` (`api`, the default, or `assistant`) and, for
  assistant tokens, `areas`: `inventory.read`, `inventory.write`, `repos.read`,
  `repos.write`, `templates.read`, `templates.write`, `credentials.names`, `jobs.read`,
  `jobs.request`. An area the token's role does not cover is refused with `422`. An empty or
  blank `name` is refused with `422` as well.
- Changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) sent by a browser from a page
  on another origin are refused with `403`, even if that page shares your domain.
  Requests from scripts and other non-browser clients are not affected.

## Conventions

- Base path `/api/v1`, JSON bodies, UTC timestamps in RFC 3339.
- Organization-scoped resources live under `/api/v1/orgs/{slug}/…`.
- The big lists (hosts, runs, alerts, users, activity) use page numbers: `?page=1&per_page=25`
  (`per_page` is 10, 25, 50 or 100), `?sort=<column>&order=asc|desc`, and the answer carries
  `total`, the number of matching rows. The other lists use cursor pagination:
  `?limit=50&cursor=…`, responses carry `next_cursor`.
- The host list reads given hosts by id: `?id=…&id=…` (at most 500 ids; ids of
  other organizations or of deleted hosts are left out). Without `page`, all of them
  come in one answer and `limit` does not apply.
- Errors are `application/problem+json` with `status`, `title`, `detail` and, for
  validation errors, an `errors` array with field locations.
- Config objects support `If-Match` with the `ETag` returned on read, so concurrent
  edits do not overwrite each other. Where `If-Match` is optional (job templates,
  playbooks), `If-Match: *` saves whatever the current version is; where it is
  required, only the concrete `ETag` is accepted and `*` answers `412`.
- A running job's log is available as server-sent events at
  `/api/v1/orgs/{slug}/jobs/{id}/stream`.

## Assistant endpoint

The assistant endpoint is `https://<your pulsix>/api/mcp`. A personal assistant token
connects per organization at `https://<your pulsix>/api/mcp/o/<organization>`; the bare
address accepts a personal token only while it holds exactly one grant (grants in
organizations that turned personal tokens off count), otherwise it answers `400`. An
organization's own assistant token keeps `/api/mcp` and may also name its own
organization in the second form. Every request is checked again, so a revoked or blocked
token, a changed role or a switched-off organization takes effect on the next call. See
[Account and security](/pulsix/user/account-and-security/#assistant-tokens).

## Your preferences

The appearance settings of the signed-in person live at `/api/v1/auth/me/preferences`.
They are personal, so the endpoint needs a signed-in browser session; a token gets `403`.

| Method | Path | Success |
|---|---|---|
| GET | `/auth/me/preferences` | 200 `{density, page_size, lists, color_mode?}` |
| PUT | `/auth/me/preferences` `{density, page_size, lists, color_mode?}` | 200, the stored document |

- `density` is `comfortable`, `standard` or `compact`; `page_size` is 10, 25, 50 or 100;
  `lists` holds the chosen columns per list.
- `color_mode` is optional and is `light`, `dark` or `system`. It is left out of the answer
  while the person has never chosen one, and the app then shows dark. A PUT without it
  (or with `null`) keeps the stored value, so a client that does not know the field never
  wipes the choice. Any other value is refused with `422`.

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

A job template's rules work the same way at `GET` and `PUT`
`/job-templates/{id}/notifications`, with `on` one of `failure`, `change` or `success`.
The body also carries `all_runs`: the ids of the channels whose rule covers every run of
the template; any other channel's rule covers manual runs only. A `PUT` without
`all_runs` means none, so a script written before it existed resets every rule to
manual-only. A channel in `all_runs` must appear in a rule, otherwise the answer is 422.

The organization's run rules are `GET` and `PUT` `/api/v1/orgs/{slug}/run-notifications`,
with the same `{rules: [{on, channels}]}` body; a `PUT` replaces all of them. Reading
needs the right to see notification channels, replacing them the right to manage them.

In a notification event, `run.trigger` can be `chain` for a follow-up run that has no
schedule or trigger.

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
webhook trigger that started the runs. Each job carries `withdrawn_at_claim`: `true` for a run
request's job that was refused when a worker picked it up because the approval had
been withdrawn in the meantime; such a job ran nothing and shows as *Not run*.

## Job templates and their variables

A job template read (`GET`, and the answers to create and `PUT`) carries an `ETag`,
the template's `revision`, and `vars_mode` (`off`, `manual` or `automatic`). Template
writes accept `If-Match` with that `ETag`; it is optional, and a stale one answers
`412`. Without `If-Match`, a write is still refused with `412` when the template
changed between Pulsix reading it and writing it — another person's save, or an
automatic sync applying the playbook's variables. A client that sends no `If-Match`
should treat such a `412` as "read again and retry".

The variables page is backed by these routes under `/api/v1/orgs/{slug}`. Reading needs
the right to see templates; everything else the right to change them.

| Method | Path | Success |
|---|---|---|
| GET | `/job-templates` | 200 `{templates: [...]}` — a template linked to its playbook also carries `variables_review` |
| GET | `/job-templates/{id}/variables` | 200 `{extra_vars_schema, extra_vars, revision, mode, source, review}` + `ETag` |
| PUT | `/job-templates/{id}/variables` `{extra_vars_schema, extra_vars}` | 200 + `ETag` |
| PUT | `/job-templates/{id}/variables/mode` `{mode}` | 200 + `ETag` — switches a linked template between `manual` and `automatic`, or unlinks it with `off` |
| POST | `/job-templates/{id}/variables/preview` | 200 `{preview, source}` — what an apply would change; saves nothing |
| POST | `/job-templates/{id}/variables/apply` `{mode, source_rev, source_synced_at?, remove_gone?, values?}` | 200 + `ETag` |
| GET | `/repos/{id}/playbooks` | 200 `{sources?, playbooks: [...]}` — the playbooks the repository's last sync discovered |
| POST | `/repos/{id}/playbooks` `{path}` | 200 `{playbook, created}` — registers a discovered path as a playbook, or returns the one already registered |

- **Fields.** A field of `extra_vars_schema` may carry `active` (absent means active),
  `origin` (`manual` when absent, `source`, `adjusted`, `gone`), `source` (`kind` —
  `argument_spec`, `vars_prompt`, `marker` or `sidecar` — with `role`, `entry_point`,
  `file` and `line`), `set_in_playbook`, and for an adjusted field `source_field`, the
  playbook's version of it. Inventory groups and shared template definitions accept
  manual fields only.
- **Values.** `extra_vars` holds the values of the active fields; secrets read as
  `{"$secret": "set"}`, and sending that back keeps the stored value. The value of an
  inactive or removed field is kept when the body leaves it out, and is not sent to
  runs. To discard it, write the field active without a value (remove or deactivate it
  again in a later write). A body without `extra_vars_schema` removes the schema and
  every kept value with it.
- **Linking.** `mode` cannot go from `off` to `manual` or `automatic` (`400`): a
  template is linked by an apply. `off` turns every field manual and keeps fields and
  values.
- **`source`** says what the playbook's variables were read from: `kind` (`repo` or
  `inline`), `commit` (for an editor playbook `text:<hash>`), `synced_at`,
  `applied_rev`, `newer`, `worker_reads`, `incomplete`, `found`, `left_out`,
  `available` and, when it is not, `reason`. **`review`** counts `gone`,
  `needs_review`, `missing_required` and `left_out`.
- **The preview** lists `added`, `changed` (with `changes`, `needs_review` and
  `reason`: `type`, `secret`, `value` or `cut`), `adjusted`, `gone`, `unchanged`,
  `left_out` and `notes` (`level`, `code`, `file`, `line`, `message`; the codes are
  listed in the [Variable sources reference](/pulsix/reference/variable-sources/#note-codes)),
  and its `source_rev`.
- **The apply** computes the preview again on the server and applies that; the
  client's copy is never applied. Send the preview's `source_rev`, and its
  `source.synced_at` **verbatim, as the string you received**, whenever the preview had
  one (leave it out only when the preview had none, as for an editor playbook): a
  different or missing value answers `409` — the repository synced again, preview
  again. `remove_gone: true` also removes the gone fields. `values` enters values
  over the stored ones — a value that no longer fits its field, the value of a new
  required field — and `null` there removes a stored value. A value problem answers
  `422` located at `body.values.<path>`. A template shared by the installation answers
  `403` to mode, preview and apply.

Creating or changing a shared job template definition with a `playbook_path` that is
not the [canonical spelling](/pulsix/admin/shared-resources/#playbook-and-variables-of-a-shared-job-template)
of a repository path answers `422`.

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

A body names `target_kind` (`host`, `inventory_group`, `monitoring_group`, `cluster`, `org`) and, except for `org`, a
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

## Assistant access and run requests

| Method | Path | Notes |
|---|---|---|
| GET | `/settings/assistant` | 200 `{settings: {assistant_enabled, approved_runs_start_follow_ups}}` |
| PUT | `/settings/assistant` `{assistant_enabled?, approved_runs_start_follow_ups?}` | Admins, signed-in browser session only. A field left out keeps its value; a body with neither answers 422 |
| POST | `/job-templates/{id}/run-requests` `{reason, host_id?}` | 201 `{request, picture, fingerprint, approval_path}`; needs the operator role. `422` when `host_id` is outside the template's limit or the template's hosts match nothing; `429` when the token already has 20 requests waiting |
| POST | `/jobs/{id}/retry-requests` `{reason}` | 201, as above, for a failed run's failed hosts; `429` as above |
| GET | `/run-requests?status=` | 200 `{requests: [...]}`; `pending`, `approved`, `rejected` or `expired` |
| GET | `/run-requests/pending-count` | 200 `{count}`: the requests waiting for a decision |
| GET | `/run-requests/{id}` | 200 `{request, picture, fingerprint, approval_path}`: `picture` is what the run would use now |
| POST | `/run-requests/{id}/approve` `{fingerprint}` | 200 `{request}`; operator role, signed-in browser session only. `409` when the request expired, was decided, or its picture no longer matches the fingerprint |
| POST | `/run-requests/{id}/reject` | 200 `{request}`; as above |

A request expires one hour after it was made. Each request carries
`requested_by_token_name` and `token_state` (`active`, `revoked`, `expired` or
`deleted`; `revoked` also when the token can no longer ask in this organization).
Activity entries made with a token carry `token_name`.
