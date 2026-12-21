---
title: Running the container
description: Start Kontorfix with Docker Compose behind a reverse proxy, set the values it needs and pin the image.
sidebar:
  order: 2
---

Kontorfix ships a Compose file that starts everything it needs. You copy two files, fill in a handful of values and start the stack. Then you open the setup wizard.

## The services

`docker/compose.yaml` runs the same Kontorfix image in several roles, next to PostgreSQL 17 and Redis 7:

| Service | What it does |
|---|---|
| `app` | Serves the admin UI, the customer portal, the API and the registry endpoints on port 8080. Runs the database migrations each time it starts. |
| `worker` | Runs background jobs, such as syncing packages from Git. |
| `scheduler` | Starts recurring work: hourly re-syncs, nightly retention and clean-up. |
| `reverb` | Optional. Sends live updates to the admin UI. Only starts with `--profile reverb`. |
| `scanner` | Vulnerability scanner for Docker images. Starts with the stack, but Kontorfix only uses it once you turn it on. |
| `postgres` | The database. |
| `redis` | Queue, cache and sessions. |

The volumes are `pgdata` (database), `redisdata`, `artifacts` (package files and Git mirrors) and `trivycache` (the scanner's database).

## 1. Get the files

Copy `docker/compose.yaml` and `docker/.env.example` from the [Kontorfix repository](https://github.com/NoiXdev/kontorfix) into one directory on the server. Rename `.env.example` to `.env`. Every service reads its settings from that `.env`.

## 2. Fill in `.env`

The file is commented. These values need your attention before the first start:

| Variable | Set it to |
|---|---|
| `APP_URL` | The public address, with scheme, for example `https://packages.example.com`. Every link Kontorfix generates is built from it. Kontorfix answers only requests for this hostname, its subdomains, `localhost`, `127.0.0.1` and the [custom domains](/kontorfix/guide/registries/#paths-and-domains) of your registries. |
| `APP_KEY` | A new random key. Generate one with `echo "base64:$(openssl rand -base64 32)"`. Keep it safe: see [Backups](/kontorfix/admin/backups/). |
| `DB_PASSWORD` | A strong password. The database container is created with the same value. |
| `TRUSTED_PROXIES` | The IP address of your reverse proxy. The shipped value covers all private networks and is too broad for production. The [status page](/kontorfix/admin/operations/#status-page) shows a warning until you narrow it. |

Leave `KONTORFIX_SETUP_REQUIRE_TOKEN` unset. Unset means the setup wizard asks for a one-time token. An empty value turns that protection off.

The file already sets the production defaults for the rest: `APP_ENV=production`, `APP_DEBUG=false`, `SECURITY_HSTS=true`, `SESSION_SECURE_COOKIE=true` and `SECURITY_CSP=report`. Once you have checked the reports, switch the Content Security Policy to `SECURITY_CSP=enforce`. Set `SECURITY_CSP_REPORT_URI` to a report collector first, or the reports only reach each visitor's browser console.

If Kontorfix has to sync from a Git server on your private network, name that host in `KONTORFIX_VCS_ALLOWED_HOSTS` (exact, or `*.example.com`). Otherwise those syncs fail, because Kontorfix only contacts public addresses by default.

## 3. Connect the reverse proxy

The `app` service is not published on the host on purpose: it should only be reachable through the proxy. At the end of `compose.yaml`, uncomment the `networks:` block, name your proxy's network there, and add `networks: [default, proxy]` to the `app` service (and to `reverb`, if you use [live updates](/kontorfix/admin/operations/#live-updates)). Then route your hostname to `app:8080`. Give the proxy a rule that matches the hostname, not every path.

Without a proxy, for a test on the server itself, publish the port on loopback only:

```yaml
ports: ['127.0.0.1:8080:8080']
```

## 4. Start the stack

In the directory with both files:

```bash
docker compose up -d
```

The `app` container migrates the database, then prints a setup token to its log. Read it with:

```bash
docker compose logs app
```

Look for the block headed `FIRST-RUN SETUP TOKEN`. It shows the wizard's address (`APP_URL` plus `/setup`) and the token. A new token is printed on every start until setup is complete. Continue with the [first setup](/kontorfix/admin/installation/first-setup/).

## Pin and verify the image

`compose.yaml` uses `docker.io/noixdev/kontorfix:latest`, which changes with every release. For production, verify a release and pin its digest. The release workflow signs each image with cosign:

```bash
cosign verify docker.io/noixdev/kontorfix:0.16.0 \
  --certificate-identity-regexp '^https://github\.com/NoiXdev/kontorfix/\.github/workflows/release\.yml@' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
docker buildx imagetools inspect docker.io/noixdev/kontorfix:0.16.0 --format '{{.Manifest.Digest}}'
```

Then set the image for every service in `.env`:

```bash
KONTORFIX_IMAGE=docker.io/noixdev/kontorfix@sha256:<digest>
```

## Logs

The containers write no log files. Everything goes to the container output, which you read with `docker compose logs -f app` (or `worker`, `scheduler`, `reverb`) or in your container management tool. Each container keeps up to five files of 10 MB. `LOG_LEVEL` in `.env` sets how much is written; `info` is a sensible level for production.

## Turning on the vulnerability scanner

The `scanner` service runs with the stack, and the `.env` already holds its addresses. To let Kontorfix use it, set `KONTORFIX_SCANNER_ENABLED=true` and run `docker compose up -d` again. The status page then shows whether the scanner answers and how old its newest result is.
