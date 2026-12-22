---
title: Operations
description: Backups, upgrades, high availability and scaling.
sidebar:
  order: 3
---

## Backups

Pulsix takes encrypted backups on a schedule and on demand, from *Settings → Instance → Backups*
or with `docker compose run --rm cli backup`. A backup holds everything the
installation keeps except the master key (`PULSIX_MASTER_KEY` from `.env`), which you
must store separately: without it a backup cannot be restored. See
[Backups and restore](/pulsix/admin/backups/) for the setup, the commands and a
walk-through for restoring on a new server.

## Upgrades

Schema migrations run automatically when the manager starts and only ever go up. Read
the [changelog](/pulsix/reference/changelog/) for notes on a release. A migration that
reworks a large table can make the first start after an upgrade take noticeably longer
on a large installation, so budget a few extra minutes rather than assuming a hang.

Repositories with requirements files install them per commit, on every run as well as
on a sync: a worker that cannot reach the galaxy server or the git hosts those files
name fails those runs. Installs live in `<repository>.requirements/` next to each
clone in the worker's cache.

Stop every manager before the new version starts. A manager older than the database
refuses to start, but one that is still running while the new version upgrades the
database keeps writing data the old way, which the new version may not pick up.

1. **Take a [backup](/pulsix/admin/backups/) first.** It is the only way back (see
   [No downgrade](#no-downgrade)):

   ```bash
   docker compose run --rm cli backup
   ```

2. **Manager and bundled worker.** In `.env`, set `PULSIX_VERSION` to the release you
   want, then pull and restart:

   ```bash
   docker compose pull
   docker compose up -d
   ```

3. **Workers you added by hand** keep the image they were started with
   (`noixdev/pulsix-worker:<version>`). Pull the new image and recreate each container.
4. **Agents last**, host by host. There is no automatic agent update yet. On each host,
   download the agent binary from the manager together with its checksum, verify it,
   install it over the existing one and restart the service:

   ```bash
   MANAGER=https://pulsix.example.net      # your manager's public URL
   ARCH=$(uname -m | sed -e 's/x86_64/amd64/' -e 's/aarch64/arm64/')
   d=$(mktemp -d)
   if curl -fsSL -o "$d/pulsix-agent"        "$MANAGER/agents/bin/linux/$ARCH" \
      && curl -fsSL -o "$d/pulsix-agent.sha256" "$MANAGER/agents/bin/linux/$ARCH.sha256" \
      && [ "$(sha256sum "$d/pulsix-agent" | cut -d ' ' -f1)" = "$(cut -d ' ' -f1 "$d/pulsix-agent.sha256")" ]; then
     sudo install -m 0755 "$d/pulsix-agent" /usr/local/bin/pulsix-agent && sudo systemctl restart pulsix-agent
   else
     echo "download failed or checksum mismatch: nothing installed" >&2
   fi
   rm -rf "$d"
   ```

   The agent keeps its identity and reconnects on its own.

Instead of these steps you can run the agent's install command again on the host: it
downloads the current agent, replaces it and restarts it on every system, and on Linux
it also refreshes the service definition, which the manual steps above do not. The
installer does not ask for a token when the agent's identity is already on the host; see
[Upgrading the agent](/pulsix/user/agents/#upgrading-the-agent).

Update in that order: manager, then workers, then agents. A worker or agent at the
manager's version or one minor version behind it is fine; anything else shows a badge
(see [Version badges](/pulsix/admin/configuration/workers-and-zones/#version-badges)).

When you upgrade to the release that lets a job template take its hosts from a Terraform workspace, stop every manager of the older release before the first manager of the new release starts, and do not run the two side by side. An older manager does not know that a template reads a workspace: if it starts a run of such a template, the run plays on every managed host of the organization instead of the hosts of the workspace's state. Upgrade the workers of each zone as well: a run that reads a workspace's state goes only to a worker of the new release with the play-uid separation in place (see [Workers for Terraform](/pulsix/user/terraform/workers/)), and stays queued until the zone has one.

### No downgrade

There is no downgrade in place. A manager that finds the database at a newer version
than it knows refuses to start. To go back to an older release, restore the backup
taken before the upgrade: stop the installation, set `PULSIX_VERSION` back to the old
release in `.env`, restore over the database (it is in use, so it needs `--replace`)
and start again:

```bash
docker compose down
docker compose run --rm cli restore --replace <name>   # asks you to type "restore"
docker compose up -d
```

Everything written since that backup is lost, including workers and agents enrolled
after it; see [Restore a backup](/pulsix/admin/backups/#restore-a-backup).

## High availability

:::caution[Not available yet]
Running several managers behind a load balancer, with automatic takeover between
them, is planned. The app does not support it yet: run one manager per installation.
:::

What works today: several workers enrolled for the same zone share that zone's jobs.
A job whose worker disappears without reporting a result is handed to another worker
of the zone, up to `PULSIX_JOB_MAX_ATTEMPTS` times (3 by default). A job that Pulsix
cannot prepare because its database is briefly unavailable goes back into the queue
and is handed out again, within the same limit. Pulsix waits before each new attempt,
30 seconds after the first failure and twice as long after each further one (at most
5 minutes), so with the default of 3 attempts about a minute and a half of database
trouble, such as a failover, is ridden out. When the database cannot be reached at all,
the job stays with its worker until the database is back and is then handed out again
about a minute later, as for a worker that disappears. Trouble that lasts longer than
the attempts can end the job with an error; run it again once the database is back, or
raise `PULSIX_JOB_MAX_ATTEMPTS` (5 attempts cover about seven and a half minutes). Database high availability is the responsibility
of the operator (managed database service, streaming replication).

## Monitoring Pulsix itself

`GET /healthz` returns `200` with the manager's version while the manager process
is serving requests. It does not check the database, so watch the database
separately. A health page with the manager's own metrics (ingest rate, queue depth,
worker and agent counts) is planned; the app does not have one yet.
