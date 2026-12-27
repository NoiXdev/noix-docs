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
- The host list groups by zone with `?group=zone` (page mode only; without `page` it
  answers `422`): the hosts come ordered by zone name, then by the chosen sort. `folded`
  names zones whose hosts are left out of the page and out of `total`; repeat it
  (`?folded=…&folded=…`, or separate ids with commas). An id that names no zone of the
  organization is ignored, a malformed one answers `400`, and `folded` without
  `group=zone` answers `422`. The answer then carries `zones`, one entry per zone with a
  matching host, folded ones included, in page order: `{zone_id, total, crit, warn, ok,
  unknown}`. `total` counts the zone's hosts that match the filters, folded or not; the
  four health counts add up to it and are present only for callers who may see checks
  (`crit`: an open critical alert, `warn`: another open alert, `unknown`: not monitored
  or a client whose agent is offline). Without `group`, nothing changes.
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
  `lists` holds, per list, the chosen `columns` (with `known`) and an optional `group`.
- `group` is the list's grouping; the host list uses `zone` or `none`, and an entry
  without it means the list's default (grouped by zone when the organization has more
  than one zone). A value that is not a short lower-case name answers `422`.
- A `PUT` replaces the whole `lists` map, but an entry **without `columns`** keeps that
  list's stored columns (and `known`), so a client can save a grouping alone;
  `columns: null` clears them back to the list's defaults. `group` is taken as sent, so
  leaving it out resets the grouping. A `GET` leaves `columns` out of an entry that has
  none stored, for example `{"group": "zone"}`.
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

Each member in `GET /members` carries `access_group_count` (the access groups they are
in) and `grant_count` (the permissions granted to them personally). `GET /orgs/{slug}`
carries `grants`: the permissions the caller holds there beyond the role with the
credential used, each `{permission, all}`, where `all` is `false` when they hold it for
some templates only.

## Access groups and permissions

[Access groups and permissions](/pulsix/user/access-groups/) live under
`/api/v1/orgs/{slug}`. Every route below needs a signed-in browser session and the owner
or admin role; any token gets `403`, whatever its role. Changes appear in the activity
feed.

| Method | Path | Success |
|---|---|---|
| GET | `/access/permissions` | 200 `{permissions: [{permission, kind, implies, request?, minimum_role}]}` — what can be granted |
| GET | `/access-groups` | 200 `{access_groups: [...]}` — each `{id, name, description, member_count, revision, grants, updated_at}` |
| POST | `/access-groups` `{name, description?}` | 201 the group + `ETag` |
| GET | `/access-groups/{id}` | 200 the group with `members: [{user_id, display_name, email, role, added_at}]` + `ETag` |
| PATCH | `/access-groups/{id}` `{name, description}` | 200 + `ETag` — requires `If-Match` |
| DELETE | `/access-groups/{id}` | 200 `{}` — its memberships and grants go with it |
| PUT | `/access-groups/{id}/members/{userId}` | 200 `{}` — adds a member; adding one already in the group changes nothing |
| DELETE | `/access-groups/{id}/members/{userId}` | 200 `{}` — removes a member, likewise idempotent |
| GET | `/access-grants?subject=&permission=&template=` | 200 `{access_grants: [...]}` |
| POST | `/access-grants` `{subject: {kind, id}, permission, all, resource_ids?}` | 201 the grant |
| PATCH | `/access-grants/{id}` `{all?, add?, remove?}` | 200 the grant |
| DELETE | `/access-grants/{id}` | 200 `{}` |
| GET | `/members/{userId}/access` | 200 `{user_id, role, groups, grants, effective}` |
| GET | `/job-templates/{id}/access` | 200 `{roles: [{role, people}], grants}` — who may run the template |
| GET | `/job-templates/{id}/runners` | 200 `{members, groups, member_total, group_total}` |

- **Permissions.** `permission` is `templates.run` (*Run templates*) or `devices.approve`
  (*Approve waiting devices*). `kind` is `template` for a permission whose grants select
  templates and empty for one that always applies to everything; `request` names what a
  holder's personal assistant token may ask for (`jobs.request` for `templates.run`).
- **A grant** is `{id, subject: {kind, id, name}, permission, all, resources: [{id,
  name}], held, updated_at}`. `subject.kind` is `user` or `group`. `all: true` covers every
  template, including those created later, and `resources` is then empty. `held` is
  `false` only for a former extra permission an older server removed during an upgrade:
  it grants nothing until it is saved again or revoked.
- **Creating.** A subject holds each permission once: a second grant of the same
  permission answers `409`; edit the existing one. `resource_ids` holds 1 to 500 template
  ids when `all` is `false`; `devices.approve` is always granted with `all: true` and no
  `resource_ids`. A permission the
  person's role already includes answers `422` (a group is never refused for that). An
  empty or unknown permission, a template of another organization, more than 500 templates
  or more than 200 groups answer `422`; a duplicate group name answers `409`.
- **Editing.** `PATCH /access-grants/{id}` adds and removes templates, so two people
  editing the same grant at once do not undo each other; `all` switches between all
  templates and the selection. A change that would leave the selection empty answers
  `422`: delete the grant instead.
- **Filters.** `subject` is `user:{id}` or `group:{id}`; `template` lists the grants whose
  selection names that template (grants of all templates are not listed).
- **A member's access.** `groups` are the member's access groups (`{id, name}`), `grants`
  their own grants and those of their groups, and `effective` per permission they hold
  `{permission, by_role, all, resources}`: what is decided, whichever way they hold it.
- **Runners.** `/job-templates/{id}/runners` is for any member who may see templates, in a
  signed-in browser session; tokens get `403`. It names up to 20 people (display names
  only) and up to 20 access groups who may run the template, with the totals.
- `PUT /members/{userId}/extra-permissions` from earlier releases still works: it replaces
  the member's personal grants of permissions that always apply to everything.

**Per row.** A job template (list, read, create and `PUT`) carries
`caller_permissions`: what the caller holds on it with this credential, by role or
grant: `templates.run`, and `jobs.request` where the credential may ask for its runs. A
job carries `caller_permissions` from its template (for a job without a template, what
the role holds) and `caller_may_cancel`, which also decides *Do not start follow-ups*.
On the jobs list both are left out when empty or false. They are hints for showing
actions; the routes decide. `GET /job-templates?caller_permission=templates.run` lists
only the templates the caller may run.

A refused run of a template outside the caller's permission answers `403` with a detail
such as *You may run other templates, not deploy-web. Ask an admin of this
organization.*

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

- **Follow-ups for permission holders.** A template carries `grant_follow_ups`:
  `as_configured` (the default) or `runnable_only`. A write without it keeps the stored
  value; setting it needs the right to change templates and to run jobs. For a caller who
  runs the template through a grant, `runnable_only` refuses a run (`POST
  /job-templates/{id}/run`) or a retry (`POST /jobs/{id}/retry-failed`) whose follow-ups
  include a template the caller may not run, with `422` and the problem's `code`
  `follow_ups_not_runnable` and `templates: [{id, name}]`, the templates refused. Send the
  run again with `follow_ups: []`, or the retry with `without_follow_ups: true`, to start
  it without follow-ups. Follow-ups named in a run's body are checked whatever the setting.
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

## Item decisions

[Item decisions](/pulsix/user/items/#decisions) live under
`/api/v1/orgs/{slug}/item-decisions`. Everyone who can see checks can read them;
operators (and above) change them.

| Method | Path | Success |
|---|---|---|
| GET | `/item-decisions` | 200 `{decisions: [...]}` |
| POST | `/item-decisions` | 201 `{decision}` |
| GET | `/item-decisions/{id}` | 200 `{decision}` |
| PUT | `/item-decisions/{id}` | 200 `{decision}` |
| DELETE | `/item-decisions/{id}` | 200 `{}` |
| POST | `/item-decisions/preview` | 200 `{matches, total, capped}` — what a pattern would match today; `matches` lists at most 200, `total` counts them all |

A decision has `scope` (`org` or `host`), for a host decision `host_id`, then
`check_key`, `match_kind` (`exact` or `glob`), `pattern`, `decision` (`ignore` or
`watch`) and `note`. A host decision also carries `host_name`, the host's name, but only
for a caller who may read hosts: an [assistant token](/pulsix/user/assistant-access/)
with *Monitoring & alerts: read* but without *Inventory: read* gets the decision without
it. It is also
absent while the host cannot be read, and from servers older than this release, so a
client should fall back to `host_id`. An item's `decided_by` (in the item lists) has the
same shape and never carries the name.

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
| POST | `/job-templates/{id}/run-requests` `{reason, host_id?}` | 201 `{request, picture, fingerprint, approval_path}`; needs the operator role, or a personal assistant token of a member whose *Run templates* covers the template. `422` when `host_id` is outside the template's limit or the template's hosts match nothing; `429` when the token already has 20 requests waiting |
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

## Terraform workspaces

Opening a plan of a workspace whose settings changed since the plan ran now answers 200 with no fingerprint and a `not_appliable` reason (`settings_moved`, `version_gone`, `expired`, `no_settings` or `not_pending`) instead of the 409 that earlier releases answered. The apply route still refuses with 409 when the plan changed under the caller. Jobs created by an automatic apply have the trigger `auto_apply`. A workspace has `GET` and `PUT /workspaces/{id}/notifications` for the channel rules of its Notifications card (reading needs read access, saving needs write access and the right to see channels). `GET /workspaces/{id}/plans/{plan}/events?run=plan|apply` returns the events of the plan's run or of the run that applied it, under the Terraform read area, so that an assistant that reads workspaces needs no access to jobs. An assistant's request for a job-template schedule without `template_id` answers 400. A 409 of a workspace, its plans, a run request's approval or rejection, or a workspace schedule's run carries a `code` next to its message: `busy`, `changed`, `decided`, `expired`, `name_taken` or `backend_taken`; a client should read the code, not the message, which may change.

A job template can take its hosts from a Terraform workspace:

- A job template has `inventory_source`, with `kind` `pulsix` or `workspace` and, for a workspace, the `workspace` (id and name) it reads; a save sends `{"kind": "workspace", "workspace_id": "…"}` or `{"kind": "pulsix"}`. Beside it, `inventory_wait` is `newest`, `all` or `skip`. A save that omits them keeps them; setting or changing the source needs an admin.
- `GET /job-templates/{id}/run-preflight` tells, before a start, whether a run would wait: the workspace, its sync state, the pending plan, the policy, `would_wait`, `would_replace`, `skipped`, and who can apply. With `?check_mode=true` it asks about a dry run: `would_replace` then names an older waiting dry run, not a real run.
- A job has `inventory_workspace`, `waiting_for` (the workspace, its sync state, the plan, `since` and who can apply), `end_reason` (`replaced_by_newer`, `skipped_not_in_sync` or `wait_expired`) with `replaced_by`, and `wait_override` for a run started anyway. The runs list's `status` filter takes `waiting_for_apply` and `not_started`.
- `POST /jobs/{id}/start-anyway` with a `note` of 3 to 500 characters starts a waiting run; it needs an admin and a signed-in session.
- `GET /workspaces/{id}/waiting-runs` lists the waiting runs, oldest first, with `total`. A workspace has `waiting_runs` (their count) and `allow_follow_ups`, which `PATCH /workspaces/{id}` sets (admins).
- A run request's picture has `inventory_workspace`, and its detail `inventory_workspace_sync_state`.
- New 409 codes: `not_in_sync` (the template skips runs while its workspace has unapplied changes; the answer carries `workspace` and `pending_plan_id`) and `in_use` (a workspace that templates or queued runs read cannot be deleted). `POST /triggers/{id}/pending/run` answers `skipped_not_in_sync` with `workspace` and `pending_plan_id` when the collected run was dropped for that reason.
- A schedule run and a webhook delivery have the outcome `skipped_not_in_sync`. A job template's notification rules take the category `not_started`. The personal notification events `run_waiting_for_apply` and `run_not_started` are new, and `plan.stopped` can be `runs_waiting`.

Hosts from Terraform (see [Hosts from Terraform](/pulsix/user/terraform/hosts/)):

- `GET /workspaces/{id}/hosts` needs read access to the workspace. It answers `listing` (`at`, `serial`, `count` and a `note`: `no_state`, `encrypted`, `unreadable`, `too_large`, `old_worker` or `sync_failed`; null while there is neither a listing nor a note) and `hosts`: the state's hosts, sorted by name and then by resource address, then the workspace's hosts it no longer lists (`in_state: false`), by resource address. A row has `name`, `address`, `groups`, `resource`, an optional `problem` (`sensitive`, `name`, `address`, `duplicate` or `variables`), `host` (`id`, `managed`, `monitored`, `removed_at`) for a host Pulsix monitors, or `unmonitorable` (`name`, `problem` or `name_taken`). Without the right to see hosts, a row has no `host` and no `name_taken`, and the hosts no longer listed are left out. A value the state marks sensitive is never returned.
- `POST /workspaces/{id}/hosts/monitor` with `refs` (1 to 500 resource addresses) needs read access to the workspace and the right to change hosts. It answers `created` (`ref`, `host_id`) and `refused` (`ref`, `reason`: `name`, `problem`, `name_taken`, `not_listed` or `already_monitored`); one refused ref does not stop the others.
- `POST /hosts/{id}/detach` needs the right to change hosts and answers the host, now `manual`. A manual host answers 409.
- A host has `source` (`manual` or `terraform`) and, for a host from Terraform, `terraform`: `groups`, `not_mirrored`, `removed_at`, `deletes_at`, `replaced_at`, `paused_until`, `listed_name`, and, for a caller who can read workspaces, `workspace` (`id`, `name`) and `ref`. The host list takes `?source=manual` or `?source=terraform`.
- Changing the name or the address of a host from Terraform answers 409, as does removing an inventory membership with `source` `terraform` (a membership has `source` `manual` or `terraform`) and deleting an inventory group that holds such memberships; each message says to detach the host (or hosts) from Terraform. Deleting a workspace that has hosts from Terraform that are not marked removed answers 409 with the code `terraform_hosts` and `host_count`, how many such hosts it has.
- The host list's `?monitored=true` leaves out hosts that the state no longer lists, and `?monitored=false` includes them: it filters on whether the host is monitored in effect.
- A workspace has `removed_host_retention_days` (0 to 365), which `PATCH /workspaces/{id}` sets (admins); saving it alone does not change the workspace's revision, so a pending plan stays appliable.
- The run preflight has `host_count`, and a run request's detail `inventory_workspace_host_count`: how many hosts the state listed when it was last read.
- An alert's `closed_reason` can be `removed`, and its `mute_reason` `terraform_apply`. The personal notification event `terraform_host_removed` is new; its inbox item's subject has `hosts` and `hosts_more`. A monitoring group's selector takes `host.source` and `host.tf_group`.
