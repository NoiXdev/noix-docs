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
- Tokens are created under *Settings → API tokens* and are bound to one
  organization and a maximum role. A token can never do more than the user who
  created it.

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

## Example

```bash
curl -H "Authorization: Bearer pxt_…" \
  "https://pulsix.example.com/api/v1/orgs/acme/hosts?managed=true&limit=20"
```
