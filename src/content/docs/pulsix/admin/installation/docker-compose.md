---
title: Docker Compose installation
description: Run Pulsix as a single-node installation with Docker Compose.
sidebar:
  order: 2
---

The single-node installation runs two containers: the manager (with its built-in
worker for the default zone) and the database. It is the right starting point for
most installations and can grow into a multi-worker setup later without
reinstalling.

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

## Additional workers

The manager container's built-in worker only ever serves one organization's
*default* zone. For any other zone — or a second worker for more throughput — start
the optional `worker` service:

```bash
# 1. Enroll it (prints a certificate, a key and the instance's certificate
#    authority; save the three blocks as files):
docker compose run --rm manager /pulsix-manager worker add --zone <slug> --name <name>
mkdir -p worker-certs
# save the blocks as worker-certs/cert.pem, worker-certs/key.pem, worker-certs/ca.pem

# 2. Start it:
docker compose --profile worker up -d worker
```

Run the `worker add` step again, with a different `--name`, for each additional
worker. See [Workers and zones](/pulsix/admin/configuration/workers-and-zones/) for
what a zone is and when to add one.

The built-in worker can be turned off entirely (`PULSIX_EMBEDDED_WORKER=0` in
`.env`) once you only want dedicated workers — useful on a manager host you would
rather keep to just serving the browser and the API.
