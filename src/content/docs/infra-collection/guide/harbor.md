---
title: harbor
description: The harbor role installs the Harbor container registry behind Traefik, upgrades it with a verified backup first, and ships backup and restore scripts.
sidebar:
  order: 13
---

The `harbor` role installs [Harbor](https://goharbor.io/) from its online installer and runs it as the compose project `harbor`. Almost everything lives below `harbor_dir` (`/opt/harbor`; the component logs are Docker's, see Gotchas); the data (database, Redis, secret key, registry blobs) lives in `harbor_data_dir` (`/opt/harbor/data`). Harbor's own nginx publishes no host port: Traefik routes `harbor_hostname` to it and terminates TLS.

**Requires Docker.** The role needs Docker with the compose plugin on the host: run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself.

Run the `traefik` role first too. The role needs Docker Compose 2.24.0 or newer and stops before it changes anything if it finds an older one.

## What it does

- Downloads the installer of `harbor_version` (kept per version in `harbor_dir/installer/`), checks its checksum and extracts it.
- Renders `harbor.yml` (mode `0600`) from the role variables and runs the installer's `prepare` only when that file or the `harbor_trivy` choice changed.
- Adds a compose override that removes nginx's host port and joins it to `harbor_traefik_network` with a Traefik router for `harbor_hostname` (priority `harbor_traefik_priority`, default `100`, so it wins over the catch-all error pages routes of the `traefik` role).
- Removes the syslog log driver that Harbor's compose file sets, so every container logs through the Docker daemon's default driver and Harbor comes back after a reboot.
- Starts Harbor and waits up to `harbor_wait_timeout` seconds until every service is healthy. A first start migrates the database and can take minutes.
- Records the installed version in `harbor_dir/installed-version`.
- Installs `/usr/local/sbin/harbor-backup` and `/usr/local/sbin/harbor-restore` (root, mode `0750`) and creates `harbor_backup_dir` (mode `0700`).

A run with the same version applies configuration changes: a changed `harbor.yml` runs `prepare` again and recreates the services, a changed route only recreates nginx.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `harbor_version` | pinned release | Harbor release tag (`vX.Y.Z`). Newer than the installed version upgrades, older is refused. |
| `harbor_hostname` | required | Host name Traefik routes to Harbor. |
| `harbor_external_url` | `https://<harbor_hostname>` | URL clients use. |
| `harbor_admin_password` | required | Initial password of the user `admin`, at least 8 characters. Keep it in a vault. |
| `harbor_db_password` | required | Password of Harbor's PostgreSQL. Keep it in a vault. |
| `harbor_storage` | `filesystem` | `filesystem` (blobs in `harbor_data_dir/registry`) or `s3`. |
| `harbor_s3` | see reference | Endpoint, region, bucket, keys and more for `s3` storage. Keep the keys in a vault. |
| `harbor_trivy` | `true` | Run the Trivy vulnerability scanner. |
| `harbor_backup_dir` | `/opt/harbor/backups` | Pre-upgrade backups and `latest`. |
| `harbor_backups_keep` | `3` | Pre-upgrade backups kept after a successful upgrade. |
| `harbor_traefik_network` | `proxy` | Network Traefik routes on. |
| `harbor_traefik_entrypoints` | `[]` | Entrypoints of the route; empty uses Traefik's default. |
| `harbor_traefik_priority` | `100` | Router priority. |
| `harbor_installer_url` | empty | Full installer URL; empty builds the GitHub release URL. |
| `harbor_installer_checksum` | empty | `get_url` checksum such as `sha256:<hex>`. |

All variables: [harbor in the reference](/infra-collection/reference/variables/#harbor).

## Example

Harbor behind Traefik with S3 storage. Large image layers need long Traefik timeouts, so the entrypoint Harbor uses sets `responding_timeouts` (see [Entrypoints](/infra-collection/guide/traefik/#entrypoints)): `read` limits how long a push may take to send a layer, `write` how long a pull may take to receive one. `0s` removes the limit; a finite `write` such as `600s` cuts off every pull that takes longer.

```yaml
- hosts: registry
  become: true
  roles:
    - noixdev.infra.docker
    - role: noixdev.infra.traefik
      vars:
        traefik_acme_email: admin@example.test
        traefik_entrypoints:
          - name: web
            port: 80
            redirect_to: websecure
          - name: websecure
            port: 443
            tls: true
            as_default: true
            responding_timeouts:
              read: 600s
              write: 0s
    - role: noixdev.infra.harbor
      vars:
        harbor_version: v2.16.0
        harbor_hostname: registry.example.test
        harbor_admin_password: "{{ vault_harbor_admin_password }}"
        harbor_db_password: "{{ vault_harbor_db_password }}"
        harbor_storage: s3
        harbor_s3:
          endpoint: https://s3.example.test
          region: region-1
          bucket: harbor-blobs
          access_key: "{{ vault_harbor_s3_access_key }}"
          secret_key: "{{ vault_harbor_s3_secret_key }}"
```

## Install, upgrade and refusals

On every run the role reads `harbor_dir/installed-version` and decides before it changes anything:

| Situation | Result |
|---|---|
| No record and no database | Install. |
| Same version | Apply configuration changes. |
| `harbor_version` newer | [Upgrade](#upgrade). |
| `harbor_version` older | Refused: the role never downgrades. Set `harbor_version` to the installed version or newer. |
| No record, but `harbor_data_dir/database` is not empty | Refused: the role does not start Harbor on a database of an unknown version, because Harbor would migrate it without a backup. If you know the version that wrote it, write it into `installed-version` (for example `v2.14.6`) and run the role again; a newer `harbor_version` then upgrades with a backup. Otherwise move the database away, install with the role and load a backup with `harbor-restore`. |
| `installed-version` is not `vX.Y.Z` | Refused, with a message naming the file. |
| `harbor_dir/upgrade-failed` exists | Refused: see [the upgrade-failed marker](#the-upgrade-failed-marker). |

### Upgrade

Raise `harbor_version` and run the role. The order is:

1. Fetch the new installer and render its configuration. This changes no running container, so a failed download (wrong version, no network, bad checksum) leaves Harbor running and untouched.
2. Write the marker `harbor_dir/upgrade-failed`.
3. Stop every service except the database and its `log` service. No push or job can land after this point.
4. Take a verified backup with `harbor-backup` into a new timestamped directory `harbor_backup_dir/<UTC time>-<old version>`, for example `20261111T120000Z-v2.14.6`.
5. Stop the database, run `prepare` and start the new version. The new Harbor migrates its database itself, which can include a major PostgreSQL upgrade.
6. Wait until Harbor is healthy, remove the marker and delete all but the newest `harbor_backups_keep` pre-upgrade backups. `latest` is never pruned.

Harbor is down from step 3 until step 6, so schedule upgrades. If a step after the backup fails, the role removes the Harbor containers, so that a reboot cannot start a half-migrated Harbor, and keeps their last logs in `harbor_dir/upgrade-failed.log`; `harbor-restore` creates them again. If the backup itself fails, Harbor is only stopped, and a reboot starts the old version again. In both cases the run fails with the exact `harbor-restore` command, or, when the backup did not complete, with the steps to retry.

## The upgrade-failed marker

While `harbor_dir/upgrade-failed` exists, every run of the role fails at once and changes nothing. The marker is a small YAML file:

```yaml
from: v2.14.6
to: v2.15.4
backup: /opt/harbor/backups/20261111T120000Z-v2.14.6
backup_complete: true
time: '2026-11-11T12:00:00Z'
```

What to do depends on `backup_complete`:

- **`true`:** the backup exists and the database may be half-migrated. Run `harbor-restore <backup>` with the path from the marker. It brings back the old version and removes the marker itself. Fix the cause before you raise `harbor_version` again.
- **`false`:** the backup did not complete and the database was not touched. Fix the cause, delete the marker by hand, then either run the role again (it backs up and upgrades again) or set `harbor_version` to the `from` version to start the old version.

You can also repair Harbor by hand and delete the marker yourself.

## Backup

`/usr/local/sbin/harbor-backup [<dir>]` writes one consistent backup of the running Harbor. Harbor does not need to stop; the database container `harbor-db` must be running, otherwise the script fails.

A backup directory (mode `0700`, files `0600`) holds:

| File | Content |
|---|---|
| `registry.dump` | `pg_dump -Fc` of the `registry` database (one `<name>.dump` per Harbor database), read back in full to verify it. |
| `secret/`, `secret.modes` | Copy of Harbor's `secret` directory and its original modes. |
| `harbor.yml` | The rendered configuration, for reference. |
| `version` | The Harbor version. |

Without an argument the target is `harbor_backup_dir/latest`, which each call replaces; with `<dir>` the directory must not exist. Without an argument the script also refuses while `harbor_dir/upgrade-failed` exists: during an upgrade, or after a failed one, the database may already belong to the new version while `installed-version` still names the old one, so the backup would be mislabelled. The backup is written next to its target and moved into place only when complete, so a failure leaves the old `latest` untouched. The script prints one line on success and exits non-zero on any failure.

### Calling it from a backup tool

Let your backup tool run the script before it reads the directory, and treat a non-zero exit as a failed backup. While an upgrade runs or after it failed, the script refuses (see above), so a nightly backup in that window fails instead of storing a mislabelled `latest`:

```sh
/usr/local/sbin/harbor-backup && backup-tool /opt/harbor/backups/latest
```

Keep the backup off the host too: it contains the database and the `secret` key that decrypts the data in it. With `harbor_storage: s3` the image blobs are in the bucket and are not part of the backup; back the bucket up separately. With `filesystem` storage, `harbor_data_dir/registry` holds the blobs and is not part of the backup either.

## Restore

`/usr/local/sbin/harbor-restore <dir>` restores a backup onto the installed Harbor. It refuses a backup of another version than `installed-version`. To restore an older backup, first install that version (see below).

It stops Harbor except the database and its `log` service, drops and reloads each database from its dump, restores `secret`, runs `prepare` with the role's `harbor.yml` (the copy in the backup is for reference only), starts Harbor, waits until it is healthy and removes the `upgrade-failed` marker if it names this backup. If a step fails, fix the cause and run it again; every step can be repeated. Do not reboot the host in between: Docker would start the stopped containers on a half-restored database.

After a restore:

- **Delete the leftovers once Harbor works.** The script moves clusters the database does not run on (left by a newer PostgreSQL after a failed upgrade) to `harbor_data_dir/database-stale-<time>`, and the old Redis data to `harbor_data_dir/redis-stale-<time>`. Nothing prunes them. `database-stale-*` can be as large as the database.
- **Users are logged out.** A restore empties Redis, which holds sessions, caches and the job queue: jobs that were queued or running are lost. Check once in the UI that scheduled garbage collection, retention and replication jobs are still there.

### Restoring a pre-upgrade backup by hand

The failed-upgrade rescue already sets `installed-version` to the old version, so `harbor-restore <backup>` works directly. If the run was interrupted (for example killed, or the host rebooted) and `installed-version` still names the new version, write the backup's version into it first:

```sh
cat /opt/harbor/backups/20261111T120000Z-v2.14.6/version
echo v2.14.6 > /opt/harbor/installed-version
harbor-restore /opt/harbor/backups/20261111T120000Z-v2.14.6
```

The installer directory of that version must still be in `harbor_dir/installer/`; the role keeps every installer it fetched. Afterwards, set `harbor_version` to the restored version in your playbook until you are ready to upgrade again.

## Gotchas

- **`harbor_admin_password` and `harbor_db_password` only apply at the first start.** Harbor reads the admin password only while it creates the database, and the database keeps the first database password. Changing either variable later does not change the running value (change the admin password in the UI). Do not change `harbor_db_password` at all: the role would write a password the database does not have.
- **Keep Harbor's `secret` directory.** `harbor_data_dir/secret` holds the key that encrypts stored credentials in the database. Without it, the credentials stored in a restored database (registry endpoints, robot secrets) cannot be decrypted, which is why every backup includes it. Do not delete it, and keep backups together with it.
- **Asset names changed in Harbor v2.16.0.** From `v2.16.0` the installer is named per architecture (`...-amd64.tgz` or `...-arm64.tgz`); the role builds the right name from the host architecture and stops on other architectures. Set `harbor_installer_url` (and optionally `harbor_installer_checksum`) for a mirror or another layout. Without a URL override the role checks the download against the release's `md5sum` file.
- **Harbor images are built for amd64 up to v2.15.** Use an amd64 host for those versions. Without `harbor_installer_url` the role refuses another platform (the host architecture, or `DOCKER_DEFAULT_PLATFORM` when it is set) before it changes anything.
- **Fixed container names.** Harbor's compose file names its containers (`nginx`, `redis`, `registry`, `harbor-db`, ...). They can collide with other stacks on the same host. The scripts address `harbor-db` by name.
- **A loopback port stays published.** Harbor's `log` service listens on `127.0.0.1:1514`. The other Harbor services depend on the container, so it keeps running, but nothing logs through it any more. It is not reachable from outside.
- **Component logs** are Docker's: `docker logs harbor-core`, `docker logs nginx` and so on. The daemon's default log driver and limits apply; the [`docker`](/infra-collection/guide/docker/) role sets `local` with a size limit, a daemon without limits keeps every line. A default driver that needs another service when a container starts (syslog or fluentd over TCP) can keep Harbor down after a reboot. With Harbor's own syslog driver a container could not start while `harbor-log` was not up yet, so Harbor stayed down after a reboot. `harbor_log_dir` (`/var/log/harbor`) keeps the files an earlier release of the role wrote; delete them when you no longer need them. Logs of jobs (scans, garbage collection) stay in `harbor_data_dir/job_logs`.
- **Traefik timeouts.** Large pushes and pulls can outlast Traefik's default entrypoint timeouts; set `responding_timeouts` on the entrypoint as in the example (`read` for pushes, `write` for pulls).
- **Disk space for upgrades.** The backup, and with a major PostgreSQL upgrade the migration, need free space on the data volume.
