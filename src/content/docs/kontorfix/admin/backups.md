---
title: Backups
description: What to back up from a Kontorfix installation (database, package storage and the app key) and how to restore it.
sidebar:
  order: 5
---

Kontorfix has no backup function of its own. You back up three things with the tools you already use, and restore them in the same way.

## What to back up

| What | Where | Why |
|---|---|---|
| The database | The `postgres` service, volume `pgdata` | Every organization, user, package, version, token, setting and log entry. |
| Package storage | The `artifacts` volume, and the bucket if you use [object storage](/kontorfix/admin/configuration/storage/) | The package files themselves, and the Git mirrors. |
| The app key | `APP_KEY` in `.env` | Stored secrets are encrypted with it. |

Keep a copy of `.env` and `compose.yaml` as well. They hold your configuration.

### Why the app key matters

Kontorfix encrypts the secrets it stores: Git and upstream credentials, private repository addresses and tokens, the mail password, the storage secret, webhook secrets, OIDC client secrets and two-factor secrets. All of them are encrypted with `APP_KEY`. A database restored without the matching key cannot read them, so two-factor setups and every stored credential would have to be set up again. Passkeys depend on the key too, unless `PASSKEYS_USER_HANDLE_SECRET` is set. Store the key apart from the backups, for example in a password manager.

Access tokens and API keys are stored only as hashes and do not depend on the key.

### What you can leave out

Redis holds the job queue, the cache and the sessions. It is not part of the backup. After a restore without it, everyone signs in again, and jobs that were waiting in the queue at the time are gone.

## Back up

Run these in the directory with `compose.yaml`. The database dump works while Kontorfix is running:

```bash
docker compose exec -T postgres pg_dump -U kontorfix -Fc kontorfix > kontorfix.dump
```

For the `artifacts` volume, copy it with a short-lived container. Replace `<project>` with your Compose project name (by default the name of the directory):

```bash
docker run --rm -v <project>_artifacts:/data:ro -v "$PWD":/backup alpine \
  tar czf /backup/artifacts.tar.gz -C /data .
```

For a bucket, use your storage provider's own backup or replication.

Take the database dump and the file copy close together, so the two match.

## Restore

1. Put `.env` (with the original `APP_KEY`) and `compose.yaml` in place.
2. Start only the database: `docker compose up -d postgres`.
3. Restore the dump:

   ```bash
   docker compose exec -T postgres pg_restore -U kontorfix -d kontorfix --clean --if-exists < kontorfix.dump
   ```

4. Restore the files and give them to the user the containers run as (uid 33):

   ```bash
   docker run --rm -v <project>_artifacts:/data -v "$PWD":/backup alpine \
     sh -c 'tar xzf /backup/artifacts.tar.gz -C /data && chown -R 33:33 /data'
   ```

5. Start everything: `docker compose up -d`.

Then open the [status page](/kontorfix/admin/operations/#status-page) and check that the database and storage checks are green.
