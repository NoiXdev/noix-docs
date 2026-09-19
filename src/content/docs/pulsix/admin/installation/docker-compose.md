---
title: Docker Compose installation
description: Run Pulsix as a single-node installation with Docker Compose.
sidebar:
  order: 2
---

The single-node installation runs the manager, the database and one worker in its
own container, plus a short-lived enrollment step for that worker. It is the right
starting point for most installations and can grow into a multi-worker setup later
without reinstalling.

## 1. Create the project directory

```bash
mkdir -p /opt/pulsix && cd /opt/pulsix
curl -fsSLO https://raw.githubusercontent.com/NoiXdev/pulsix/main/deploy/compose/docker-compose.yml
curl -fsSL https://raw.githubusercontent.com/NoiXdev/pulsix/main/deploy/compose/.env.example -o .env
```

## 2. Fill in the environment

Edit `.env`:

```dotenv
DB_PASSWORD=change-me
PULSIX_MASTER_KEY=            # openssl rand -hex 32
PULSIX_PUBLIC_URL=https://pulsix.example.com
PULSIX_STATUS_DOMAIN=status.example.com   # optional, for public status pages
```

The master key encrypts every secret Pulsix stores (SSH keys, notification tokens,
mail credentials). Generate it once and **back it up**. Without it a database backup
cannot be restored.

## 3. Start

```bash
docker compose up -d
docker compose logs -f manager
```

The manager applies its database schema on first start and listens on port 8080.
Point your reverse proxy at it with TLS, for example with Traefik labels or a Caddy
site block:

```caddy
pulsix.example.com {
    reverse_proxy manager:8080
}
```

## 4. First setup

Open the public URL in a browser. Pulsix detects that no user exists and starts the
[first setup](/pulsix/admin/installation/first-setup/).

## Updating

```bash
docker compose pull
docker compose up -d
```

Schema changes are applied automatically and are always backwards compatible within
a major version. See [Operations](/pulsix/admin/operations/) for backups before
upgrades.

## The worker

Playbooks, ad-hoc commands, connection tests and repository syncs run on the
`worker` container, never in the manager. The worker has no access to the database
and does not hold the master key.

It is enrolled automatically by the `worker-enroll` step: once the first setup has
created your organization, that step registers the worker for the organization's
`default` zone, hands it its certificate and exits. Until then the worker waits
(`docker compose logs worker` shows it waiting). Restarting the installation reuses
the existing enrollment; it does not register another worker.

To enroll it for a different zone or organization, set `PULSIX_WORKER_ZONE`,
`PULSIX_WORKER_ORG` or `PULSIX_WORKER_NAME` in `.env` before the first start.
If more than one organization exists when the worker is enrolled, `PULSIX_WORKER_ORG`
is required: every organization has its own `default` zone, so the enrollment step
stops with a message asking for it. Set it and run `docker compose up -d` again. An
already enrolled worker is not affected by organizations created later.

## Additional workers

For any other zone, or a second worker for more throughput, enroll another worker:

```bash
docker compose run --rm --no-deps manager worker add --zone <slug> --name <name>
```

Pass only `worker add …` after the service name. The command prints a certificate,
a key and the instance's certificate authority; save the three blocks as
`cert.pem`, `key.pem` and `ca.pem` and start the worker as shown in
[Workers and zones](/pulsix/admin/configuration/workers-and-zones/#adding-a-worker-with-a-certificate-bundle).
Run the command again, with a different `--name`, for each additional worker.

### Workers on other machines

The manager's worker port (8444) is not published by default, because the bundled
worker reaches the manager inside the installation. To serve a worker on another
machine, publish it with a `docker-compose.override.yml` next to
`docker-compose.yml`:

```yaml
services:
  manager:
    ports:
      - "8444:8444"
```

The port only accepts workers presenting a certificate this installation issued.

## The built-in worker

`PULSIX_EMBEDDED_WORKER=1` runs a worker inside the manager container instead. It is
off by default and meant only for trusted single-tenant setups — see
[Workers and zones](/pulsix/admin/configuration/workers-and-zones/#the-built-in-worker-trusted-single-tenant-setups-only)
for why and for its limits.
