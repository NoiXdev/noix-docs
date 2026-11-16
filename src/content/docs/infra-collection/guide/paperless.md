---
title: paperless
description: The paperless role runs Paperless-ngx v3 with PostgreSQL, Tika, Gotenberg and an SMB scanner share in Docker Compose behind Traefik, imports an old installation once, and updates with a dump and a file snapshot first.
sidebar:
  order: 21
---

The `paperless` role runs [Paperless-ngx](https://docs.paperless-ngx.com/) v3 as one compose project in `paperless_dir` (`/opt/paperless`): Paperless, PostgreSQL, a Redis-compatible broker (Valkey), Tika and Gotenberg (Office documents and e-mails) and a Samba container that shares the consume directory with a scanner. Every image is pinned. The web UI is reached only through [Traefik](/infra-collection/guide/traefik/); no HTTP port is published. The role installs on a new host, takes over an export of an old installation once, updates with a database dump and a file snapshot first and rolls back on its own when an update fails. It is meant to run unattended, for example every night from a scheduler. A run with nothing to do changes nothing.

**Requires Docker.** The role needs Docker Engine **25 or later** with the compose plugin: the webserver's health check uses `start_interval`, which older engines do not know. Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself. The [`traefik`](/infra-collection/guide/traefik/) role (or a Traefik of your own with an external Docker network) must be there for the web UI.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `paperless_version` | pinned release | Paperless-ngx tag, `X.Y.Z` without a `v`. The major must be 3. Newer than the installed version updates, older is refused. |
| `paperless_hostname` | required | Host name of the Traefik route; `paperless_url` (`https://<hostname>`) is derived from it. |
| `paperless_secret_key` | required | Django secret key, at least 32 characters. Keep it in a vault. |
| `paperless_db_password` | required | Password of the PostgreSQL user. Keep it in a vault. To change it later, see [Changing the database password](#changing-the-database-password). |
| `paperless_admin_user`, `paperless_admin_password` | empty | First admin. Needed for a fresh install without import only. Keep the password in a vault. |
| `paperless_dir` | `/opt/paperless` | Directory of the compose project. Its basename is the project name. |
| `paperless_data_dir` | `<paperless_dir>/data` | The data. Can be a mountpoint of its own, see [Data on a volume](#data-on-a-volume). |
| `paperless_data_dir_mountpoint` | `false` | Fail every run unless `paperless_data_dir` is a mountpoint. |
| `paperless_env` | `{}` | More `PAPERLESS_*` settings for the Paperless container. |
| `paperless_tika` | `true` | Run Tika and Gotenberg. |
| `paperless_samba`, `paperless_samba_bind`, `paperless_samba_password` | `true`, required, required | The scanner share, see [The scanner share](#the-scanner-share). |
| `paperless_import_dir`, `paperless_import_passphrase` | empty | An export to import once, see [Moving an old installation](#moving-an-old-installation). |
| `paperless_dumps_keep` | `3` | Backups kept before updates. |
| `paperless_health_timeout` | `300` | Seconds to wait for the webserver and the database to become healthy. |

See the [variable reference](/infra-collection/reference/variables/#paperless) for the full list.

```yaml
- hosts: docs
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.paperless
      vars:
        paperless_hostname: paperless.example.test
        paperless_secret_key: "{{ vault_paperless_secret_key }}"
        paperless_db_password: "{{ vault_paperless_db_password }}"
        paperless_admin_user: admin
        paperless_admin_password: "{{ vault_paperless_admin_password }}"
        paperless_samba_bind: 192.0.2.10
        paperless_samba_password: "{{ vault_paperless_samba_password }}"
        paperless_env:
          PAPERLESS_OCR_LANGUAGE: deu+eng
          PAPERLESS_TIME_ZONE: Europe/Berlin
```

The compose file is `compose.yaml` in `paperless_dir` with mode `0600`, because it holds the secret key and the passwords. Values reach the containers verbatim, a `$` included. `paperless_env` takes any `PAPERLESS_*` setting except the ones the role sets itself (the database, broker, Tika, URL, secret key, directories, the user and group IDs and the admin); those are refused, naming the key. YAML booleans become `true` and `false`.

## States

Each run reads the host and picks one state:

| State | When | What the role does |
|---|---|---|
| install | There is no compose file and none of the data subdirectories | Creates the layout, starts the stack, waits for it to be healthy and creates the first admin. |
| import | As install, and `paperless_import_dir` is set and not recorded yet | As install, but imports the export instead of creating an admin. See [Moving an old installation](#moving-an-old-installation). |
| update | `paperless_version` is newer than the installed version | Backs up, starts the new version and checks it. See [Updates](#updates). |
| reconfigure | Same version, but the compose file, `smb.conf` or the Samba password file differs from what the role writes | Writes the files, brings the stack to the compose file, restarts Samba when its files changed and checks health. It takes no backup: the version and so the schema stay. |
| noop | Nothing differs | Starts and restarts nothing. |

A noop run still fails when a container is not running or the webserver and the database are not both healthy within `paperless_health_timeout` seconds, so a scheduler notices a dead Paperless. It starts nothing itself; start the project with `docker compose up -d` in `paperless_dir`.

The role refuses, before it changes anything:

- a `paperless_version` older than the installed one (Paperless cannot migrate its database down) or with another major than 3;
- a `paperless_postgres_image` older than PostgreSQL 18. From 18 on the image keeps its cluster below `/var/lib/postgresql` (in `18/docker`), which the role binds to `paperless_data_dir/postgres`; older images declare the volume `/var/lib/postgresql/data`, so Docker would put the database on an anonymous volume outside `paperless_data_dir`, and `docker compose down` would leave the documents without it;
- a `paperless_postgres_image` whose major differs from the database in `paperless_data_dir/postgres`: a new major does not read the old cluster, so set the image back or upgrade the cluster first. The role does no PostgreSQL major upgrades;
- more than one PostgreSQL cluster under `paperless_data_dir/postgres`, for example one left behind by a manual `pg_upgrade`: it cannot tell which is current. Move the old cluster aside (out of `postgres/`), then run the role again;
- left-over data without a compose file: it does not install over it;
- a `paperless_db_password` that the database does not take, see [Changing the database password](#changing-the-database-password);
- a compose file that is not YAML. The message names the file but not the parser's error, which could quote a line of the file and with it a secret; `docker compose config --quiet` in `paperless_dir` shows the error;
- a missing `paperless_secret_key`, `paperless_db_password`, first admin (fresh install) or Samba setting, and a `paperless_env` that holds a key the role owns.

### Changing the database password

PostgreSQL takes the password from the compose file only when it creates the database. A new `paperless_db_password` alone would reach Paperless but not the database, and Paperless could not log in. So when `paperless_db_password` differs from the password in the compose file, the role asks the database whether it takes the new one, and if it does not, refuses before it changes anything. To change the password:

1. Set it in the database first: in `paperless_dir`, run `docker compose exec db psql -U paperless -d postgres` and enter `\password paperless` (an `ALTER USER paperless PASSWORD` that keeps the password off the command line and out of the shell history).
2. Put the same password into `paperless_db_password` and run the role. The run is a reconfigure that recreates the containers with the new password.

## Data on a volume

`paperless_data_dir` holds the subdirectories `media`, `data` (index and classifier), `consume`, `export`, `postgres` and `redis`, and the `backups` of updates. It can be the mountpoint of a block volume that you mount with `base_mounts` of the [`base`](/infra-collection/guide/base/) role:

```yaml
base_mounts:
  - src: /dev/disk/by-id/scsi-0HC_Volume_12345678
    path: /srv/paperless
paperless_data_dir: /srv/paperless
paperless_data_dir_mountpoint: true
```

Only an install or an import creates the subdirectories, and the containers bind them without creating a missing one. A volume that is not mounted after a reboot (`nofail`) therefore keeps the containers from starting; Docker does not make an empty database and does not pile scans on the root disk. A run that finds the compose file but not all of `media`, `data`, `consume`, `postgres` and `redis` fails, in every state, creates nothing and tells you to mount the volume and run again.

- This also covers an update that was interrupted while it put the data back: `data` and `media` are missing between two renames. The message about the missing subdirectories can then show before the message of a marker. Mount the volume (or put the directories back from the backup), then run the role again.
- With `paperless_data_dir_mountpoint: true`, every run first fails unless `paperless_data_dir` is a mountpoint, so an install never writes onto an empty mountpoint directory of the root disk.

**Backups of the server do not cover volumes.** Hetzner's server backups and snapshots, for example, do not include volumes. The role's dumps lie in `backups/` on the same volume as the data, so they protect against a failed update, not against losing the volume. Back the data up separately.

## Moving an old installation

Paperless imports an export only into an empty installation, and only from exactly the same version. The role does the import once; two steps are yours, on the old host:

1. Upgrade the old installation to at least 2.20.15, then to the exact v3 release the role pins (`paperless_version`). Version 3 needs `PAPERLESS_DBENGINE`, a secret key and, with MariaDB, InnoDB tables. The old database engine stays on the old host.
2. Run `document_exporter` there (optionally with a passphrase) and copy the export directory to the new host **below `paperless_data_dir/export`**, for example `/opt/paperless/data/export/old`. The directory must hold the `manifest.json` that the exporter writes, and everything in it must be **readable by `paperless_uid`**, because the importer runs as that user: after a copy as root, run `chown -R 1000:1000 /opt/paperless/data/export/old` (with the default `paperless_uid` and `paperless_gid`).

Then set `paperless_import_dir` to that directory (and `paperless_import_passphrase` if you used one) and run the role on a host without a Paperless installation. The role:

1. Checks the export: `paperless_import_dir` lies below `paperless_data_dir/export` and is not that directory itself (the role refuses otherwise); it has a `manifest.json`; its version, from `metadata.json` or `version.json`, equals `paperless_version` exactly; a passphrase is given when the export needs one; and `paperless_uid:paperless_gid` can read every file and directory in it (the message names the first ones it cannot). There must be no compose file yet; an import into an existing installation is refused ("not empty") and nothing is deleted.
2. Creates the layout and starts the stack without Samba, so no scan arrives during the import.
3. Runs `document_importer` once Paperless is healthy.
4. Writes `imported.yml` (version, source, a checksum of the manifest and the time) in `paperless_dir`, removes the marker, then starts Samba. If only Samba fails to start (for example because port 445 is taken on `paperless_samba_bind`), the import stays done and recorded; the run fails and says so. Fix the cause and start Samba with `docker compose up -d` in `paperless_dir`.

From then on `paperless_import_dir` is ignored: the next run with the variable still set is a noop, also after later updates. Remove the variable at your leisure; keep the export until you are sure of the result.

API tokens are not part of an export. Create them again in Paperless after the move.

### A failed import or install

While an install or import runs, the role keeps a marker `install-incomplete` in `paperless_dir`; an import's marker names its source. It is removed when the first admin exists (install) or the import is recorded. After a failure the marker stays and every later run refuses and changes nothing, because the database may be half filled. A failed install or import stops the stack, Samba included, so no scan is consumed into an installation you are about to remove, and deletes nothing. The failure message says what to remove to start over, and it is the same for both:

- First check that nothing in the installation is worth keeping, for example that Paperless holds no documents you need (start it with `docker compose up -d` to look).
- Run `docker compose down` in `paperless_dir` (for an install, only if the compose file exists).
- Remove the compose file `compose.yaml` and the marker `install-incomplete` in `paperless_dir`, and the subdirectories `media`, `data`, `consume`, `postgres` and `redis` of `paperless_data_dir`. Only these.
- **Keep `paperless_data_dir/export`**: it may hold your export. Do not delete `paperless_data_dir` as a whole, and do not touch `backups/`.
- Run the role again. It writes `smb.conf` and the Samba password file again itself.

A marker beside `imported.yml` means the import completed and the run stopped before it removed the marker. The role then refuses with a message that says so and changes nothing; check Paperless, then remove only the marker (`rm <paperless_dir>/install-incomplete`), not the data.

## The scanner share

With `paperless_samba` on (the default), a Samba container ([dockurr/samba](https://github.com/dockur/samba)) shares the consume directory as one share (`paperless_samba_share`, `consume`) for one user (`paperless_samba_user`, `scanner`). The scanner writes scans there and Paperless consumes and removes them.

- **`paperless_samba_bind` and `paperless_samba_password` are required.** Port 445 is published only on the address in `paperless_samba_bind`; there is no default and no `0.0.0.0` default, because Docker publishes ports past the host firewall. Bind it to a private or VPN address, for example the address a VPN such as Tailscale reaches over its subnet routes, never to a public one.
- **SMB2 is the minimum.** `paperless_samba_min_protocol` (default `SMB2`) accepts `SMB2`, `SMB2_02`, `SMB2_10`, `SMB3`, `SMB3_00`, `SMB3_02` and `SMB3_11`. SMB1 (`NT1`, `CORE`, `LANMAN`) is never offered and fails validation. Guests are refused.
- **Scans stay readable and deletable by Paperless.** Samba writes as `paperless_uid:paperless_gid` (default `1000:1000`), the same IDs Paperless runs with, and the consume directory is `0770`.
- The share name may hold letters, digits, `-` and `_`; the user name lowercase letters, digits, `-` and `_`. The password must be one line.
- Setting `paperless_samba: false` removes `smb.conf` and the password file and the container with them.

After an update, Samba starts only once the new version is healthy, and during a rollback it comes back with the restored stack, so a scan written over the share during an update waits for a version that stays. A scan that was already in the consume directory when the update started can still be consumed by the new version before it fails; after a rollback its original is then only in `backups/<backup>-failed/media`, so look there.

## Updates

Raise `paperless_version` and run the role. Paperless migrates its database schema on start, so the role takes a backup before the new version starts. For an update it:

1. Pulls the new image. A failed pull changes nothing.
2. Stops the webserver and Samba, so nothing writes during the backup.
3. Makes the backup `backups/<UTC time>-<installed version>/` in `paperless_data_dir` (mode `0700`): `paperless.dump` (`pg_dump -Fc`, read back in full to check it), `data/` (a full copy of the index and classifier), `media/` (a copy made of hard links, which costs inodes but no space on the same filesystem) and the compose file it ran with. Paperless can rename or regenerate files during an update, so a database rollback alone could point at files that no longer match. The backup is made below a `.partial` name and renamed when complete.
4. Writes the new files, starts the stack without Samba and waits up to `paperless_health_timeout` seconds for the webserver and the database to be healthy.
5. Removes the oldest backups so that the newest `paperless_dumps_keep` remain (only complete backups named by time and version are pruned), then starts Samba. If only Samba fails to start (for example because port 445 is taken on `paperless_samba_bind`), the update stays: the run fails without a rollback and without a marker. Fix the cause and start Samba with `docker compose up -d` in `paperless_dir`.

After the containers are healthy, the role checks that Paperless can use its database: `manage.py migrate --check` and a read of the documents run in the webserver container as the `paperless` user, each bounded by what is left of `paperless_health_timeout`, but at least 10 seconds. An update whose new release starts healthy while a migration is not applied counts as failed and is rolled back. A run without changes fails the same way while the database does not answer, so a broken database stays red instead of passing on running containers.

A failure before the backup is complete removes the partial backup, starts the installed version again and fails; nothing else changed: the role removes `update-in-progress` again and writes no `update-failed`.

### Rollback

When anything but the start of Samba fails after the backup, the role:

1. Stops the webserver and puts the previous compose file, `smb.conf` and password file back (files the previous version did not have are removed).
2. Starts the previous database, drops and recreates the database empty and loads the dump (not `--clean`, so tables the new version added do not survive).
3. Moves what the failed attempt left in `data/` and `media/` to `backups/<backup>-failed/` and puts the snapshot in their place (media as hard links again), entry by entry: neither directory ever goes missing, so a rollback or restore stopped there can simply be run again. A move that fails stops it before the backup's copy is put in place, so nothing of the failed attempt is lost; the rollback then fails as described below.
4. Starts the previous stack, Samba included, and checks health.

The run then fails with "update to X failed, rolled back to Y". If the rollback fails too, the message names the backup and the steps to restore by hand.

**`<backup>-failed` directories are never pruned.** They hold what the failed attempt left in `data/` and `media/`. Look at them, then remove them by hand (`rm -rf`) once you do not need them.

### The marker of a failed update

A failed update writes `update-failed` in `paperless_dir`. It is YAML with `failed_version`, `rolled_back_to` (empty when the rollback failed), `backup`, `time` and, when the rollback failed, `restore_error`. While the marker names the pinned version, every run fails before it changes anything, so a nightly run does not try the same broken update again. A marker without a `failed_version` blocks every version; one that is not YAML stops the run too. **A marker whose rollback failed too (an empty `rolled_back_to`) blocks every version**, not only the failed one: the database may be empty or half restored, and any version would take a fresh backup of that state and remove the marker, the last pointer to the real backup. The run then refuses every `paperless_version`, before it changes anything, and its message names the backup and the steps to restore by hand. Restore from the named backup (`paperless.dump`, `data/` and `media/`), start Paperless and check it, then remove the marker (`rm <paperless_dir>/update-failed`). Pinning another version does not help until then. For a rollback that worked, go on like this:

- Pin another version. The first successful run with it removes the marker.
- Or remove the marker (`rm <paperless_dir>/update-failed`) to try the same version again, once the cause is fixed.

### An update that did not finish

From its first change until it is healthy or rolled back, an update keeps a marker `update-in-progress` in `paperless_dir`. It is YAML (root, mode `0600`) with `from_version`, `to_version`, `step` (`backup` or `update`), `backup` (once the step is `update`) and `time`. It comes with copies of the compose file (`update-in-progress.compose.yaml`), of `smb.conf` (`update-in-progress.smb.conf`) and of the Samba password file (`update-in-progress.samba-pass`), where they exist. The copies hold secrets, so they are readable by root only; all of these files are removed when the update is healthy or rolled back, the marker first: a run stopped in between leaves only copies, which the next run removes.

A run that was killed or lost its connection leaves the marker behind, and the next run does not take the half-done update for a finished one:

- **The step is `backup`.** Nothing but the backup was touched. The next run removes the partial backup and the marker, then goes on as any run does: it updates only while `paperless_version` is still newer than the installed version.
- **The step is `update`.** Every later run refuses and changes nothing. Its message names both versions and the backup. Paperless may be stopped, running the new version or half migrated, so look at it first, then choose:
  - Restore: set `paperless_restore_interrupted: true` for one run. The role restores the backup and puts back the files from before the update: the compose file, `smb.conf` and the Samba password file, then the database, `data/` and `media/` from the backup. The run ends there and does not try the update again; the next run, without the variable, does.
  - Or keep Paperless as it is: check that it works, remove the marker (`rm <paperless_dir>/update-in-progress`) and run the role again.

If the restored stack is not healthy, the role writes `update-failed` as a failed rollback does and fails, see [The marker of a failed update](#the-marker-of-a-failed-update). A restore that finds a `<backup>-failed` directory of an earlier rollback of the same backup keeps it and moves what it finds now to `<backup>-failed-<UTC time>`. What the failed attempt left in `data/` and `media/` is in `<backup>-failed`. A healthy restore is a successful run, so it also removes an `update-failed` of another version, as the first successful run does.

`paperless_restore_interrupted` is for one run: remove it after the run. It is refused when there is no interrupted update, and so is a marker that is not YAML, lacks its keys or cannot be read, and a restore whose copies or dump are missing; the message names the file. A marker beside the `install-incomplete` marker of an import is refused too, naming both files. If `update-failed` stands beside `update-in-progress` and both name the same backup (a rollback that stopped after it wrote the first), the role removes `update-in-progress` and its copies, and `update-failed` decides. A run that another check refuses (another PostgreSQL major, say) leaves both files as they are; the first run that gets past its checks removes `update-in-progress`. With `paperless_restore_interrupted` set beside an `update-failed` of the same backup, the variable itself is refused: there is nothing left to restore, so remove it. Beside an `update-failed` of another backup, the refusal of that `update-failed` says that the variable does not apply while it stands: deal with `update-failed` first, then run the role again with the variable. An `update-failed` of another backup is left from an earlier update that was rolled back; the role then handles `update-in-progress` as described above, so a marker with step `update` is still refused, or restored with `paperless_restore_interrupted`.

## Proxy and TLS

The webserver joins the external Docker network `paperless_traefik_network` (`proxy`) and carries the Traefik labels of a router for `paperless_hostname`. `paperless_traefik_entrypoints` selects entrypoints (empty uses Traefik's default ones) and `paperless_traefik_priority` (`100`) keeps the route above catch-all routers such as the error-page routes of the `traefik` role. Traefik terminates TLS; plain HTTP stays on the compose networks.

`paperless_trusted_proxy_count` (default `1`, one Traefik) tells Paperless how many proxies add to `X-Forwarded-For`; it sets the client address the login rate limit uses. Without it, every login through the proxy would count against the proxy's address. Raise it when another proxy sits in front of Traefik.

## Gotchas

- **Pin the exact release.** An export imports only into the same version, so the old installation must be brought to `paperless_version` before it is exported.
- **No downgrades and no PostgreSQL major change.** Both are refused before any change, and so is a PostgreSQL image older than 18.
- **Dumps are not offsite backups.** The role backs up before updates only, on the data volume. Scheduled and offsite backups are yours to set up.
- **A new database password goes into the database first.** See [Changing the database password](#changing-the-database-password).
- **The first admin is created once.** `paperless_admin_user` and `paperless_admin_password` are used on a fresh install only; later changes go through Paperless.
- **Valkey instead of Redis.** The broker runs Valkey, which speaks the same protocol, as Paperless' own v3 compose file does.
- **Tika and Gotenberg are on by default.** Set `paperless_tika: false` to run without them.
