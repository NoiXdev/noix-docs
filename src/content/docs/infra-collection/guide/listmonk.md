---
title: listmonk
description: The listmonk role runs listmonk and PostgreSQL in Docker Compose, takes over an existing installation, updates it with a dump first and rolls back on its own when an update fails.
sidebar:
  order: 16
---

The `listmonk` role runs [listmonk](https://listmonk.app/) and its PostgreSQL database as one compose project in `listmonk_dir` (`/opt/listmonk/listmonk-app`), with the containers `<listmonk_name>_db` and `<listmonk_name>_app` (`listmonk_app_db` and `listmonk_app_app`). It installs listmonk on a new host, takes over an installation that is laid out the same way, pins the version, updates it and, when an update fails, puts the previous version and its data back. It is meant to run unattended, for example every night from a scheduler. A run with nothing to do changes nothing.

**Requires Docker.** The role needs Docker with the compose plugin on the host: run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself. The role does not set up a reverse proxy or TLS; see [Proxy and TLS](#proxy-and-tls).

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `listmonk_version` | pinned release | listmonk release tag (`vX.Y.Z`). Newer than the running version updates, older is refused. |
| `listmonk_dir` | `/opt/listmonk/listmonk-app` | Directory of the compose project. Its basename is the project name. |
| `listmonk_name` | `listmonk_app` | Prefix of the container names `<name>_db` and `<name>_app`. |
| `listmonk_bind`, `listmonk_port` | `127.0.0.1`, `9000` | Address and host port listmonk's HTTP server is published on. |
| `listmonk_postgres_image` | `postgres:17` | PostgreSQL image. The role does no major upgrades. |
| `listmonk_db_user`, `listmonk_db_name` | `listmonk` | PostgreSQL user and database. |
| `listmonk_db_password` | required | Password of the database user. Keep it in a vault. |
| `listmonk_db_password_old` | empty (the old role's `listmonk`) | Password an existing installation's database uses until the role changes it. |
| `listmonk_admin_user`, `listmonk_admin_password` | empty | First admin. Needed for a fresh install only. Keep the password in a vault. |
| `listmonk_dumps_keep` | `3` | Dumps kept in `backups/`. |
| `listmonk_health_timeout` | `120` | Seconds to wait for `/health` after a start. |
| `listmonk_postpone_limit` | `3` | Runs in a row an update may be postponed before the run fails. |

See the [variable reference](/infra-collection/reference/variables/#listmonk) for the full list.

```yaml
- hosts: mail
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.listmonk
      vars:
        listmonk_version: v6.2.0
        listmonk_db_password: "{{ vault_listmonk_db_password }}"
        listmonk_admin_user: admin
        listmonk_admin_password: "{{ vault_listmonk_admin_password }}"
```

## States

Each run reads the host and picks one state:

| State | When | What the role does |
|---|---|---|
| install | There is no compose file and no listmonk container | Creates the layout, starts the database, runs `listmonk --install --idempotent` with the first admin and starts listmonk. |
| reconfigure | The running version equals `listmonk_version`, but the compose file or the database password differs | Dumps the database, applies the change and checks `/health`. This is how an existing installation is taken over. |
| update | `listmonk_version` is newer than the running version | Dumps, upgrades the database, starts the new version and checks `/health`. See [Updates](#updates). |
| noop | Nothing differs | Pulls, starts and restarts nothing. |

A noop run still fails when the app container is not running or listmonk does not answer `/health` within `listmonk_health_timeout` seconds, so a scheduler notices a dead listmonk. It starts nothing itself; start the project with `docker compose up -d` in `listmonk_dir`.

The first admin (`listmonk_admin_user` and `listmonk_admin_password`) is needed on a fresh install only. It is passed to `--install` and written nowhere on the host. In every other state the variables are not used.

An install is refused when `listmonk_dir/data/postgresql/data` already holds a database but no compose file and no container exists. Move the data away, or put back the compose file and containers so the role can take them over.

The compose file is `docker-compose.yaml` with mode `0600`, because it holds the database password.

## Taking over an installation

The role takes over an installation in its own layout in place: the compose file `docker-compose.yaml` in `listmonk_dir`, the project named after that directory, exactly the containers `<listmonk_name>_db` and `<listmonk_name>_app`, the data in `data/postgresql/data` and `data/listmonk/uploads`. It checks all of this before it changes anything and refuses with the expected and the found layout when they differ.

Before the first run, read the facts from the host and set the variables to match:

```bash
docker ps --format '{{.Names}}\t{{.Image}}'
docker inspect <app container> --format '{{ index .Config.Labels "com.docker.compose.project.working_dir" }}'
docker exec <app container> ./listmonk --version
```

- Set `listmonk_dir` and `listmonk_name` to the directory and the container prefix you found.
- **Pin `listmonk_version` to the running version or newer.** An image tag such as `latest` is not a version, so the role reads the version from the listmonk binary of the running image. A pin lower than that version fails before anything changes, because listmonk cannot migrate its database down. Pinning the running version only reconfigures; a newer pin also updates, in the same run.
- Set `listmonk_db_password`. Installations of the old role used the database password `listmonk`; an empty `listmonk_db_password_old` (the default) means that one. If the password was changed by hand, set `listmonk_db_password_old` to it, or the role refuses to start: a database that takes neither password is never touched.

The first run dumps the database, **changes the database password** to `listmonk_db_password` (and writes it into the compose file), recreates what changed and waits for `/health`. This also happens when the first run is an update: the password is changed after the dump and before the upgrade. Whatever else reads the password, such as a script of your own, needs the new one afterwards. If anything fails, the role puts the old compose file and the old password back along with the data.

## Updates

Raise `listmonk_version` and run the role. For an update the role:

1. Pulls the new image. A failed pull changes nothing.
2. Dumps the database to `backups/<UTC time>-<running version>.dump` (`pg_dump -Fc`, read back in full to check it). A dump never overwrites another one, and the newest `listmonk_dumps_keep` are kept. If the dump fails, for example because the disk is full, nothing else happens and the run fails.
3. Stops listmonk and, on the first run of a taken-over installation, sets `listmonk_db_password`.
4. Runs the new release's `listmonk --upgrade --yes` against the database.
5. Writes the compose file with the new version, starts listmonk and waits up to `listmonk_health_timeout` seconds for it to answer `/health`.

The compose file on disk names the new version only from the upgrade on, and names the last version that worked again after a rollback. A later `docker compose up -d`, by hand or by another tool, therefore always starts a version that works.

### Rollback

When anything fails after the dump, the role restores:

1. It writes the previous compose file back, with mode `0600`.
2. It sets the previous database password back, when the first run changed it.
3. It drops and recreates the database empty and loads the dump into it. The database is recreated rather than cleaned, so tables that the newer listmonk added do not survive or block the restore.
4. It starts the previous version and checks `/health`.

The run then fails with "update to X failed, rolled back to Y". If the rollback fails too, the message names the dump and says how to restore by hand. A failed reconfigure is restored the same way.

### The marker of a failed update

A failed update writes `update-failed` in `listmonk_dir` with the failed version, the version it rolled back to, the dump and the time. While the marker names the pinned version, every run fails before it changes anything, so a nightly run does not try the same broken update again and again. To go on:

- Pin another version. The first successful run with it removes the marker.
- Or remove the marker (`rm <listmonk_dir>/update-failed`) to try the same version again, once the cause is fixed.

### Postponed updates

An update waits while a campaign is sending (status `running`): upgrading the database under a running campaign would interrupt it. The run stays green with a warning and counts the postponed runs per version in `update-postponed` in `listmonk_dir`. The run that reaches `listmonk_postpone_limit` in a row fails, so a campaign that never ends does not hold the update back unnoticed. Like a run without changes, a postponed run starts and restarts nothing, but fails at once when the app container is not running or listmonk does not answer `/health`. A run that goes ahead with the update removes the count, and so does any other successful run. Pause or finish the campaign, or keep the version where it is.

## Restoring a dump by hand

Use this when a rollback failed, or to go back to an older dump. The dumps are in `listmonk_dir/backups/`. In `listmonk_dir`, with the compose file of the version that matches the dump (the role restores it with mode `0600`; the old role used `0444`):

```bash
docker compose stop app
docker exec -i listmonk_app_db psql -U listmonk -d postgres \
  -c 'DROP DATABASE "listmonk" WITH (FORCE)' \
  -c 'CREATE DATABASE "listmonk" OWNER "listmonk"'
docker exec -i listmonk_app_db pg_restore --single-transaction --exit-on-error \
  -U listmonk -d listmonk < backups/<dump file>
docker compose up -d
```

Replace the container name, the user and the database with your `listmonk_name`, `listmonk_db_user` and `listmonk_db_name`.

- Recreate the database empty and **do not use `--clean`**: `--clean` drops only the objects that are in the dump, and tables a newer listmonk added (with foreign keys to the old ones) would block the drops.
- `--single-transaction --exit-on-error` makes the restore all or nothing.
- Dropping and creating the database needs `listmonk_db_user` to be a superuser or to have CREATEDB. That is true for the official `postgres` image, where the user named by `POSTGRES_USER` is the superuser.
- If the database password differs from the one in the compose file you put back, set it with `ALTER USER` before you start listmonk.

## Proxy and TLS

listmonk publishes `listmonk_bind:listmonk_port` (`127.0.0.1:9000`) and nothing else. TLS and the public host name belong to the proxy in front of it. On a CloudPanel server that is a reverse-proxy site: add a site of the type reverse proxy with `http://127.0.0.1:9000` as the target and let CloudPanel issue the certificate. With the `traefik` role, route the host name to the published port yourself.

The health check uses `/health` on `listmonk_bind:listmonk_port` directly (`/api/health` needs a login session), so it does not depend on the proxy.

## Gotchas

- **`latest` is not a version.** An installation that runs `listmonk/listmonk:latest` is read from the binary of its image. The role replaces the tag with the pinned version, so after the takeover the version is explicit.
- **Pin at least the running version.** A lower pin fails before any change; there are no downgrades.
- **The database password changes on takeover.** See [Taking over an installation](#taking-over-an-installation).
- **No PostgreSQL major upgrade.** The role keeps `listmonk_postgres_image` as it is; a new major version needs a dump and restore of your own.
- **Dumps are the only backup.** The role dumps before every change, but it does not take scheduled backups of its own, and the dumps lie on the same host.
- **No listmonk settings.** The role manages the containers, not what you configure in listmonk's admin interface.
- **Uploads are not in the dump.** `data/listmonk/uploads` stays where it is; a rollback does not touch it.
