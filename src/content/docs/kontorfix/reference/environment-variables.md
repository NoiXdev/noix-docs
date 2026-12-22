---
title: Environment variables
description: Every value an operator sets in the .env file of a Kontorfix installation, with its default and what it does.
sidebar:
  order: 2
---

Kontorfix reads its settings from the `.env` file next to `compose.yaml`. Start from `docker/.env.example` in the [repository](https://github.com/NoiXdev/kontorfix), as described in [Running the container](/kontorfix/admin/installation/docker/). After a change, run `docker compose up -d` again so the containers pick it up.

**Default** in the tables is the value Kontorfix uses when the variable is not set at all. Where `docker/.env.example` sets something else, the meaning says so. A dash means the unset value is of no use in a Docker installation: keep the template's value. Mail, package storage and sign-in with OIDC are set in the admin UI, not here.

## Application

| Variable | Default | Meaning |
|---|---|---|
| `APP_URL` | `http://localhost` | The public address, with scheme. Links are built from it. Requests are answered only for this hostname, its subdomains, `localhost`, `127.0.0.1` and registry custom domains. Required. |
| `APP_KEY` | none | Encrypts stored secrets. Required. Generate it once and keep it, see [Backups](/kontorfix/admin/backups/#why-the-app-key-matters). |
| `APP_PREVIOUS_KEYS` | empty | Earlier app keys, comma separated, still accepted when reading data encrypted with them. |
| `APP_ENV` | `production` | Leave it at `production`. |
| `APP_DEBUG` | `false` | Shows error details in the browser. Never turn it on for a public instance. |
| `APP_NAME` | — | The application name. The template sets `Kontorfix`. The session cookie and the Redis prefixes no longer follow it. |
| `LOG_LEVEL` | `debug` | How much is logged. `info` is a sensible level for production. See [Logs](/kontorfix/admin/installation/docker/#logs). |

`LOG_CHANNEL` is set to `stderr` by `compose.yaml` for every service, so the value in `.env` has no effect.

## Image

These are read by Docker Compose itself, not by Kontorfix.

| Variable | Default | Meaning |
|---|---|---|
| `KONTORFIX_IMAGE` | `docker.io/noixdev/kontorfix:latest` | The image every Kontorfix service runs. Pin a verified digest, see [Pin and verify the image](/kontorfix/admin/installation/docker/#pin-and-verify-the-image). |
| `KONTORFIX_SCANNER_IMAGE` | `aquasec/harbor-scanner-trivy:0.31.4` | The image of the `scanner` service. |
| `SCANNER_LOG_LEVEL` | `info` | Log level of the `scanner` service. |

## Database

| Variable | Default | Meaning |
|---|---|---|
| `DB_CONNECTION` | `sqlite` | The template sets `pgsql`, for the PostgreSQL container. |
| `DB_HOST` | `127.0.0.1` | The template sets `postgres`, the Compose service. |
| `DB_PORT` | `5432` | |
| `DB_DATABASE`, `DB_USERNAME` | — | The template sets `kontorfix` for both. Keep them: the `postgres` service in `compose.yaml` creates the database and user with exactly that name. |
| `DB_PASSWORD` | empty | The database password. The `postgres` container is created with the same value, so set it before the first start. Left unset, the app connects with an empty password while `postgres` falls back to `change-me`, and the two do not match. |

## Cache, queue and sessions

| Variable | Default | Meaning |
|---|---|---|
| `REDIS_HOST` | `127.0.0.1` | The template sets `redis`, the Compose service. |
| `REDIS_PORT`, `REDIS_PASSWORD` | `6379`, none | For a Redis of your own. |
| `CACHE_STORE`, `QUEUE_CONNECTION`, `SESSION_DRIVER` | `database` | The template sets `redis` for all three. |
| `SESSION_LIFETIME` | `120` | Minutes of inactivity before a session ends. |
| `SESSION_COOKIE` | derived from `APP_NAME` | The template pins `kontorfix_session`. Changing it signs everyone out. |
| `CACHE_PREFIX`, `REDIS_PREFIX` | derived from `APP_NAME` | The template pins `kontorfix_cache_` and `kontorfix_database_`. Give each instance its own values if several share one Redis. |
| `SESSION_SERIALIZATION` | `php` | `json` is the safer format. Switching signs everyone out once. |
| `SESSION_SECURE_COOKIE` | on outside local development | Send the session cookie over HTTPS only. The template sets `true`. |

## Security

| Variable | Default | Meaning |
|---|---|---|
| `TRUSTED_PROXIES` | `10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,127.0.0.1` | Addresses allowed to set the forwarded client address. Narrow it to your reverse proxy. The [status page](/kontorfix/admin/operations/#status-page) warns until you do. |
| `SECURITY_HSTS` | `false` | Sends HSTS. The template sets `true`. |
| `SECURITY_CSP` | `off` | Content Security Policy: `off`, `report` or `enforce`. The template sets `report`. |
| `SECURITY_CSP_REPORT_URI` | none | Where browsers send policy violations. Without it, `report` only reaches each visitor's console. |
| `AUTH_PASSWORD_TIMEOUT` | `900` | Seconds one password confirmation stays valid. See [Password confirmation](/kontorfix/admin/security/#password-confirmation). |
| `PASSKEYS_USER_HANDLE_SECRET` | the value of `APP_KEY` | Secret behind passkey user handles. Set it, and passkeys no longer depend on `APP_KEY`. |
| `KONTORFIX_SETUP_REQUIRE_TOKEN` | unset | Leave it unset: then the setup wizard asks for the token printed at start. An empty value turns that protection off. |
| `KONTORFIX_CORS_ALLOWED_ORIGINS` | empty | Other websites allowed to call `/api/*` from a browser, comma separated. Empty means only the instance itself. |
| `KONTORFIX_API_DOCS_ENABLED` | `true` | `false` removes the API reference at `/docs/api` and `/docs/api.json`. The page loads a script from a third-party server. |

## Tokens and API keys

| Variable | Default | Meaning |
|---|---|---|
| `KONTORFIX_REGISTRY_TOKEN_TTL_DAYS` | `0` | Default lifetime in days for registry tokens created without an expiry. `0`: no expiry. |
| `KONTORFIX_API_KEY_MAX_TTL_DAYS` | `0` | Longest lifetime in days an API key may be given. `0`: no limit. |
| `KONTORFIX_API_KEY_SUCCESSOR_MAX_TTL_DAYS` | `90` | Longest lifetime of a key created with another key. `0`: no limit. |

Changes apply only to tokens and keys created afterwards. See [Tokens and API keys](/kontorfix/admin/security/#tokens-and-api-keys).

## Mail

Mail is set up in the admin UI under *System* → *E-Mail*, see [Mail](/kontorfix/admin/configuration/mail/). The `MAIL_*` variables (`MAIL_MAILER`, default `log`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`) and `POSTAL_DOMAIN` and `POSTAL_KEY` are only the fallback until settings are saved there.

## Live updates

Only needed with the optional `reverb` service. Leave the block commented out otherwise. Setup and the image you have to build are in [Live updates](/kontorfix/admin/operations/#live-updates).

| Variable | Default | Meaning |
|---|---|---|
| `BROADCAST_CONNECTION` | `null` | `reverb` turns on live updates. |
| `REVERB_APP_ID` | none | An ID of your choice, for example `kontorfix`. |
| `REVERB_APP_KEY` | none | A value of your own. It is public. |
| `REVERB_APP_SECRET` | none | A fresh secret, `openssl rand -hex 32`. The websocket server refuses to start without one, or with a published example value. |
| `REVERB_HOST` | none | The public websocket hostname, for example `ws.packages.example.com`. |
| `REVERB_SCHEME` | `https` | |
| `REVERB_PORT` | `443` | Leave it unset. |
| `REVERB_ALLOWED_ORIGINS` | host of `APP_URL` | Websites allowed to open a websocket. |

## Packages and Git

| Variable | Default | Meaning |
|---|---|---|
| `KONTORFIX_VCS_ALLOWED_SCHEMES` | `https,ssh` | Transports allowed for Git. |
| `KONTORFIX_VCS_ALLOWED_HOSTS` | empty | Git hosts on a private network that may be contacted anyway, exact or `*.example.com`. Without them, syncs from such a host fail. |
| `KONTORFIX_NPM_MAX_TARBALL_BYTES` | `104857600` (100 MiB) | Largest npm package that can be published. |
| `KONTORFIX_PYTHON_MAX_DIST_BYTES` | `209715200` (200 MiB) | Largest Python file that can be uploaded. The server accepts at most about 80 MiB per upload, whatever this says. |
| `KONTORFIX_COMPOSER_MAX_DIST_BYTES` | `104857600` (100 MiB) | Largest archive taken from a mirrored Composer source. |
| `KONTORFIX_DIST_BUILD_LOCK_WAIT` | `15` | Seconds a download waits for another request already building the same Composer archive. |
| `KONTORFIX_MIRROR_LOCK_WAIT` | `330` | Seconds a sync waits for another sync of the same Git mirror before it gives up. Leave it unset unless your repositories are very large. |
| `KONTORFIX_INCOMING_WEBHOOK_SECRET` | empty | Secret of the old shared webhook endpoint. Empty turns it off. Per-hook [incoming webhooks](/kontorfix/guide/webhooks-and-notifications/#incoming-webhooks) have their own secrets. |

## Upstream cache

How the cache for [upstreams](/kontorfix/guide/upstreams-and-mirrors/#the-cache) behaves.

| Variable | Default | Meaning |
|---|---|---|
| `KONTORFIX_UPSTREAM_CACHE_TTL` | `300` | Seconds upstream metadata stays valid. |
| `KONTORFIX_UPSTREAM_CACHE_MAX_BYTES` | `5368709120` (5 GiB) | Size of the whole cache. The oldest files make room when it is full. Size it against the `artifacts` volume. |
| `KONTORFIX_UPSTREAM_CACHE_MAX_ARTIFACT_BYTES` | `104857600` (100 MiB) | Larger files are passed through but not cached. |
| `KONTORFIX_UPSTREAM_MAX_METADATA_BYTES` | `16777216` (16 MiB) | Largest metadata document an upstream may answer with. |
| `KONTORFIX_UPSTREAM_CACHE_PRUNE_DAYS` | `30` | Cached files older than this are removed daily. |
| `KONTORFIX_UPSTREAM_FETCH_LOCK_WAIT` | `15` | Seconds a request waits for another one already fetching the same file. `0` turns waiting off. |
| `KONTORFIX_UPSTREAM_FETCH_LOCK_TTL` | `300` | Seconds before a fetch lock left behind is released. |

## Docker images

| Variable | Default | Meaning |
|---|---|---|
| `KONTORFIX_OCI_SWEEP_BLOB_LIMIT` | `1000` | Most layers one [storage clean-up](/kontorfix/admin/configuration/retention/#storage-clean-up) run deletes. |
| `KONTORFIX_SCANNER_ENABLED` | `false` | Turns on vulnerability scanning, see [Turning on the vulnerability scanner](/kontorfix/admin/installation/docker/#turning-on-the-vulnerability-scanner). |
| `KONTORFIX_SCANNER_URL` | none | Address of the scanner. The template sets `http://scanner:8080`. |
| `KONTORFIX_SCANNER_REGISTRY_URL` | `APP_URL` | Address the scanner pulls images from. The template sets `http://app:8080`. |
| `KONTORFIX_SCANNER_ALLOWED_HOSTS` | empty | Private hosts Kontorfix may contact for scanning. The template sets `scanner`. |
| `KONTORFIX_SCANNER_REQUEST_TIMEOUT` | `30` | Seconds for one call to the scanner. |
| `KONTORFIX_SCANNER_HEALTH_TIMEOUT` | `5` | Seconds the status page waits for the scanner. |
| `KONTORFIX_SCANNER_TIMEOUT` | `600` | Seconds one scan may take. |
| `KONTORFIX_SCANNER_POLL_INTERVAL` | `5` | Seconds between checks for a scan result. |
| `KONTORFIX_SCANNER_RESCAN_LIMIT` | `200` | Images scanned again per scheduled run. |
| `KONTORFIX_SCANNER_FRESHNESS_DAYS` | `7` | Days before the status page reports the newest result as too old. |

An empty value for one of the scanner numbers counts as unset.
