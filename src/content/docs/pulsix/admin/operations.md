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
the [changelog](/pulsix/reference/changelog/) for notes on a release. Some releases
briefly take a write lock on alert history while migrating; on a large, long-running
installation this can make the first start after an upgrade take noticeably longer,
with alerting paused for its duration, so budget a few extra minutes rather than
assuming a hang. Likewise, the release that speeds up a host's run list fills it once from
the run history, which takes longer the more runs and hosts you have.

The release that installs requirements per commit runs them on every run of a
repository with requirements files, not only on its sync: a worker that cannot reach
the galaxy server or git hosts now fails those runs. Installs live in
`<repository>.requirements/` next to each clone in the worker's cache; a leftover
`<repository>.galaxy` directory from earlier releases is removed on the first install
and may otherwise be removed by hand. Some requirements files that installed before
are now refused — see the [changelog](/pulsix/reference/changelog/).

Stop every manager before the new version starts. A manager older than the database
refuses to start, but one that is still running while the new version upgrades the
database keeps creating runs, and those runs never appear in their host's run list.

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

   The agent keeps its identity and reconnects on its own; it needs no new token. Do
   not run the install script again for an update: it asks for an enrollment token,
   overwrites the agent's configuration, and does not restart a running service, so the
   old binary would keep running.

Update in that order: manager, then workers, then agents. A worker or agent at the
manager's version or one minor version behind it is fine; anything else shows a badge
(see [Version badges](/pulsix/admin/configuration/workers-and-zones/#version-badges)).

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

The manager is stateless: run several manager containers behind a load balancer
against the same database. Exactly one instance runs the scheduler and alert sweeper
at a time; takeover happens automatically when that instance stops. Workers are
redundant per zone. Database high availability is the responsibility of the
operator (managed database service, streaming replication).

:::note[Availability]
Multi-instance managers and worker takeover ship with v0.6.
:::

## Monitoring Pulsix itself

`GET /healthz` returns `200` with the manager's version while the manager process
is serving requests. It does not check the database, so watch the database
separately. A health page with the manager's own metrics (ingest rate, queue depth,
worker and agent counts) is planned; the app does not have one yet.
