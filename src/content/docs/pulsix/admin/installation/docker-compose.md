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
DB_PASSWORD=                  # openssl rand -hex 32
PULSIX_MASTER_KEY=            # openssl rand -hex 32
PULSIX_PUBLIC_URL=https://pulsix.example.com
PULSIX_VERSION=0.1.0          # pin a release; "latest" is the newest final release
```

The first three are required: `docker compose up` refuses to start while any of them is
empty. The master key must be exactly 64 hex characters. The other variables in
`.env` are optional; see
[Environment variables](/pulsix/admin/configuration/environment-variables/#compose-installation).

The master key encrypts every secret Pulsix stores (SSH keys, notification tokens,
mail credentials). Generate it once and **back it up**, somewhere other than your
backups. Without it a Pulsix backup cannot be restored; see
[Backups and restore](/pulsix/admin/backups/).

## 3. Start

```bash
docker compose up -d
docker compose logs -f manager
```

The manager applies its database schema on first start and is published on port
8080 of the host (`PULSIX_HOST_PORT` changes that), and its agent and worker port
on 8444 (see [Workers on other machines](#workers-on-other-machines)). Put a reverse proxy with TLS in
front of it. Either point your own proxy at that port, for example with a Caddy site
block on the same host:

```caddy
pulsix.example.com {
    reverse_proxy localhost:8080
}
```

or use the bundled Traefik proxy, which gets a Let's Encrypt certificate on its own.
Set `PULSIX_DOMAIN` (the public hostname) and `TRAEFIK_ACME_EMAIL` in `.env`, then
start the installation with the `proxy` profile:

```bash
docker compose --profile proxy up -d
```

Use one or the other, not both.

### Tell Pulsix about your proxy

Behind a reverse proxy, every request reaches the manager from the proxy's address.
Pulsix only believes the real client address the proxy passes on when the proxy is
listed in `PULSIX_TRUSTED_PROXIES` in `.env`. Without it, webhook allowlists never
match a real sender, the activity log records the proxy for every action, and all
webhook callers share one budget for refused calls.

- **The bundled proxy** (`docker compose --profile proxy up -d`) is trusted
  automatically: it gets the fixed address `10.213.73.254` on the installation's
  own network, which no other container can receive.
- **Your own proxy:** set `PULSIX_TRUSTED_PROXIES` to the address the manager sees it
  connect from, as narrowly as possible (a single address rather than a network).
  Never list a range that ordinary clients connect from: a trusted address can claim
  to be any client.

The installation's network uses the fixed range `10.213.73.0/24`. If that collides
with a network you already use, change `PULSIX_NETWORK_SUBNET`,
`PULSIX_NETWORK_RANGE` and `PULSIX_PROXY_ADDR` together (see `.env.example`).

## 4. First setup

Open the public URL in a browser. Pulsix detects that no user exists and starts the
[first setup](/pulsix/admin/installation/first-setup/), which asks for the setup token the
manager printed to its log (`docker compose logs manager | grep -i "setup token"`). Moving to this server from
another one? Stop the manager and [restore a backup](/pulsix/admin/backups/#restore-on-a-new-server)
instead of running the setup.

## Updating

```bash
docker compose run --rm cli backup   # a backup taken before the update: the only way back
# set PULSIX_VERSION in .env to the release you want
docker compose pull
docker compose up -d
```

`PULSIX_VERSION` takes a release's image tag, the version without a leading `v`
(`0.1.0`). Release candidates (`0.1.0-rc.1`) are published under their own tag only;
`latest` always names the most recent final release.

Schema changes are applied automatically when the manager starts, and only ever go
forward. Update workers and then agents afterwards, and see how to go
back in [Operations](/pulsix/admin/operations/#upgrades); [Backups and restore](/pulsix/admin/backups/)
covers the backups.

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

The bundled worker runs playbooks under a second, unprivileged account
rather than its own, so that a playbook aimed at the worker itself cannot
read the worker's certificate and key — see
[Playbook uid separation](/pulsix/admin/security/#playbook-uid-separation).
`docker-compose.yml` sets this with `PULSIX_WORKER_PLAY_UID`; put
`PULSIX_WORKER_PLAY_UID=` (empty) in `.env` to turn it off.

The worker also runs with an init process, so that anything a run leaves behind is
cleaned up instead of piling up until the container restarts. A worker you start
yourself with `docker run` needs `--init` for the same; see
[Workers and zones](/pulsix/admin/configuration/workers-and-zones/#adding-a-worker-with-a-token).

## Additional workers

For any other zone, or a second worker for more throughput, enroll another worker:

```bash
docker compose run --rm --no-deps cli worker add --zone <slug> --name <name>
```

Run it through the `cli` service, which has the manager's configuration but receives
no web traffic, and pass only `worker add …` after the service name. The command prints a certificate,
a key and the instance's certificate authority; save the three blocks as
`cert.pem`, `key.pem` and `ca.pem` and start the worker as shown in
[Workers and zones](/pulsix/admin/configuration/workers-and-zones/#adding-a-worker-with-a-certificate-bundle).
Run the command again, with a different `--name`, for each additional worker.

### Workers on other machines

The manager's agent and worker port is published on port 8444 of the host
(`PULSIX_GRPC_HOST_PORT` changes that). Agents on your hosts and workers on other
machines connect to it directly, not through your reverse proxy, so open it in the
firewall to wherever they run. The port only accepts workers and agents that
present a certificate this installation issued, or enroll with a token from it.

The enrollment commands name `PULSIX_PUBLIC_URL`'s host with port 8444. If you
publish the port on another host port, or agents reach the manager under another
name, set `PULSIX_GRPC_PUBLIC_ADDR` (`host:port`) in `.env`.

To enroll a worker on that machine with a one-time token, use **Add worker** on the
Workers page and follow
[Workers and zones](/pulsix/admin/configuration/workers-and-zones/#adding-a-worker-with-a-token).
The token is never part of a compose file or of a command's arguments: it is set in
front of the start command (`PULSIX_ENROLL_TOKEN=… docker compose up -d`), so the file
can be saved or committed. Creating the token needs a signed-in browser session; an
API token is refused.

## The built-in worker

`PULSIX_EMBEDDED_WORKER=1` runs a worker inside the manager container instead. It is
off by default and meant only for trusted single-tenant setups — see
[Workers and zones](/pulsix/admin/configuration/workers-and-zones/#the-built-in-worker-trusted-single-tenant-setups-only)
for why and for its limits.
