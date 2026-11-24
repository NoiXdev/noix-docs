---
title: backrest
description: The backrest role runs Backrest, a web UI and scheduler for restic, as a systemd service, and backs up apps (files and database dumps) to an S3 repository with failure reports.
sidebar:
  order: 31
---

The `backrest` role installs [Backrest](https://github.com/garethgeorge/backrest) (a web UI and scheduler for [restic](https://restic.net/)) as a native systemd service and backs up the apps on the host to one restic repository, for example on S3 storage. It owns `/etc/backrest/config.json`: the repository, the plan, the retention, the prune and check schedules and the web logins all come from variables. The role needs no Docker itself; the dumps of Compose apps call `docker exec`, so the `docker` role comes first on such hosts.

## What it does

- Downloads the release of `backrest_version`, checks its SHA-256 (a version the role has no checksum for is refused before any change, unless you give one in `backrest_sha256`) and installs `/usr/local/bin/backrest`. The service `backrest` runs as root, because it must read every app's files.
- Writes `config.json` (mode `0600`) with one repository, one plan and the logins of `backrest_users`. The web UI always requires a login. Backrest's own state in that file (the repository id, the sync identity, the write counter) is carried over from run to run.
- Backs up on `backrest_schedule` with the retention of `backrest_retention`, prunes on `backrest_prune_schedule` and checks the repository on `backrest_check_schedule`.
- Installs two scripts that the plan calls: `/usr/local/sbin/backrest-prepare` before each snapshot (it dumps the databases, runs the command dumps and checks the paths) and `/usr/local/sbin/backrest-finish` after it (it marks the backup as failed when something was left out, and sends the report).
- Lists only `backrest_dump_dir` as the plan's path. `backrest-prepare` hands restic the other paths (those of the active apps and `backrest_extra_paths`) at each backup, in `/var/lib/backrest/targets`, and only those that exist: restic fails a whole backup, healthy apps included, when one path it is given is missing.
- Waits for a running backup (restic, or the prepare and finish scripts around it) before it changes anything, up to `backrest_restart_wait` seconds, and fails without changing anything after that. A run that dies after writing a change but before the restart leaves a marker, so the next run restarts Backrest even though the files already match.
- Checks the web UI and, as its last task, the age of the last good backup.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `backrest_users` | none, required | Logins of the web UI, a list of `{name, password_bcrypt}`. See [The login](#the-login). |
| `backrest_repo_uri` | none, required | The restic repository, for example `s3:https://s3.example.com/bucket/prefix`. |
| `backrest_repo_password` | none, required | The repository password. Keep it in a vault, and a copy outside the host. |
| `backrest_repo_env` | `{}` | Environment of restic for the repository, for example `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. Keep it in a vault. |
| `backrest_apps` | `[]` | The apps to back up. See [Apps](#apps). |
| `backrest_extra_paths` | `[]` | More paths to back up. One that is missing fails the backup; the rest is still saved. |
| `backrest_excludes` | `[]` | Exclude patterns of the plan. |
| `backrest_bind` | `127.0.0.1:9898` | Where the web UI listens. Keep it on loopback or a private address. |
| `backrest_instance` | inventory host name | The instance name in the snapshots. Do not change it later. |
| `backrest_schedule` | `0 2 * * *` | Cron expression of the backup (five fields), in the host's local time. |
| `backrest_retention` | 7 daily, 4 weekly, 6 monthly | Snapshots to keep. |
| `backrest_prune_schedule`, `backrest_check_schedule` | `0 5 * * 0`, `0 6 1 * *` | Cron expressions of the prune and of the repository check. |
| `backrest_check_read_percent` | `5` | Share of the data in percent a check reads. |
| `backrest_dump_dir` | `/var/lib/backrest-dumps` | Directory of the database dumps (mode `0700`); it is always in the plan. |
| `backrest_dump_timeout` | `3600` | Seconds a dump may take. |
| `backrest_notify_type` | `discord` | `discord` or `healthchecks`. |
| `backrest_notify_url` | empty | Where the failure reports go. Empty sends nothing. Keep it in a vault. |
| `backrest_max_age_hours` | `25` | The run fails when the last good backup is older. |
| `backrest_restart_wait` | `1800` | Seconds to wait for a running backup before a restart. |

All variables: [backrest in the reference](/infra-collection/reference/variables/#backrest).

## The login

`password_bcrypt` is the base64 of a bcrypt hash. Make it with this command, which reads the password from the variable `BACKREST_PASSWORD`, so it is in no process list and no shell history (it needs `htpasswd` from `apache2-utils`):

```bash
BACKREST_PASSWORD='the password' sh -c 'printf %s "$BACKREST_PASSWORD" | htpasswd -inBC 10 "" | tr -d ":\n" | base64 | tr -d "\n"'
```

Keep the hash in a vault. A value that is not that base64 is refused before anything changes.

## Apps

Each entry of `backrest_apps` has these keys:

| Key | Meaning |
|---|---|
| `name` | Required. Lowercase letters, digits, hyphens and underscores, starting with a letter or digit; unique. |
| `requires_path` | An absolute path. While it does not exist the app counts as not installed and is skipped. If it disappears after a role run made the app active, the backup fails until the next role run. |
| `paths` | Absolute paths to back up. A path that is missing or empty (an unmounted volume) fails the app. |
| `dump` | A database dump or a command, see below. |

A `postgres` dump runs `pg_dump -Fc` inside the one running container of the Compose project and service you name, writes it to `backrest_dump_dir/<name>.dump` and checks that `pg_restore --list` can read it. A `command` dump runs an executable and backs up the directory it writes:

```yaml
- hosts: core
  become: true
  roles:
    - noixdev.infra.docker
    - role: noixdev.infra.backrest
      vars:
        backrest_users:
          - name: admin
            password_bcrypt: "{{ vault_backrest_password_bcrypt }}"
        backrest_repo_uri: s3:https://s3.example.com/backups/core
        backrest_repo_password: "{{ vault_backrest_repo_password }}"
        backrest_repo_env:
          AWS_ACCESS_KEY_ID: "{{ vault_backrest_s3_key }}"
          AWS_SECRET_ACCESS_KEY: "{{ vault_backrest_s3_secret }}"
        backrest_notify_type: discord
        backrest_notify_url: "{{ vault_backrest_notify_url }}"
        backrest_apps:
          - name: shop
            paths: [/srv/shop]
            dump:
              type: postgres
              project: shop
              service: db
              user: shop
              database: shop
          - name: notes
            requires_path: /opt/notes
            dump:
              type: command
              command: /usr/local/bin/notes-dump
              output: /srv/notes-dump
```

- `dump.project`, `dump.service`, `dump.user` and `dump.database` are required for `postgres`.
- **`dump.command` is one executable path, without arguments**, and `dump.output` is required for it.
- **`dump.output` of a command dump must be a directory.** restic keeps a path it is given, and a single file could not be left out of the snapshot when its dump fails; a directory's content can. A command that leaves a file or an empty directory there fails the app.
- **Nothing you back up may lie in `backrest_dump_dir`.** That directory holds the role's own dumps; anything in it that the current backup did not write is left out. A path or `dump.output` there is refused.
- **Keep `requires_path` off the storage whose loss should be detected**, for example on the root disk next to the app's Compose file, not on its data volume. If that storage is lost, the backup fails once, but after the next role run the app counts as not installed and is skipped.

## When an app fails

An app that fails (a dump that errors, times out or is unreadable, a missing or empty path, a command that leaves no directory or an empty one, a `requires_path` that is gone) is **left out of the snapshot while the healthy apps are still backed up**. The backup then shows as failed in the UI, and one report goes out. The last good dump of the failed app stays on the disk but is not in that snapshot. Every file in `backrest_dump_dir` that the current backup did not write is left out as well (the dump of an app that is skipped, not yet in the plan or removed from `backrest_apps`, and any other file), so a snapshot never holds a stale dump. The next backup starts clean.

Backrest itself sends a report when restic fails or warns (a partial backup, for example a file it could not read); `backrest-finish` sends the report for an incomplete backup, because Backrest sends none for a failing hook. Either way there is one message per failed backup. After a restic warning `backrest-finish` does not run, so the backup does not count as good and `last-success` stays where it was.

## Reports

Set `backrest_notify_url` to a Discord webhook (`backrest_notify_type: discord`) or to a Healthchecks ping URL (`healthchecks`). With Healthchecks a failure goes to `/fail`, and every complete backup pings the URL itself, so the check is up again after a failure and the next failure alerts again. **`backrest_notify_type` is `discord` or `healthchecks`; generic webhooks are not supported**, because Backrest 1.14.1 has no handler for them, and any other value is refused. A URL with whitespace (also a trailing line break), quotes or backslashes in it is refused.

The URL is a secret: for the scripts the role keeps it in files of mode `0600` that curl reads, so it is on no command line, in no script and in no output. Backrest's own report hook needs it too, so it is also in `config.json` (mode `0600`), and **every user who can log in to the web UI can read it in the repository's settings**. An empty URL removes the files and the report hook.

## The age check

The last task of the run reads the age of the last good backup (the file `/var/lib/backrest/last-success`, touched after every complete backup). **The role run fails when the last good backup is older than `backrest_max_age_hours`.** The configuration is applied first, so the run fails only at the end, and the message names the age. A host without a good backup counts from the first run of the role, so a fresh install has the same grace period. Because the run is the check, a nightly playbook run of the role finds a missed night.

## Restoring

1. Open the web UI (see Gotchas for how to reach it) and log in.
2. Open the repository and its plan, pick a snapshot and use *Restore* for the path you need. Give a target directory that is not the live path, so that nothing is overwritten by accident. Backrest puts the last element of the restored path below the target: restoring `/srv/shop` into `/tmp/restored` gives `/tmp/restored/shop`, and restoring the dump directory gives `/tmp/restored/backrest-dumps/shop.dump`.
3. For a file, copy it back from the target. For a database, load the dump into the database container, for example into a new database first:

   ```bash
   docker exec -i "$(docker ps -q --filter label=com.docker.compose.project=shop --filter label=com.docker.compose.service=db)" pg_restore -U shop -d shop_restored --no-owner < /tmp/restored/backrest-dumps/shop.dump
   ```

The same works through Backrest's API (`POST /v1.Backrest/Restore`, with the repository, plan, snapshot, path and target), and the role's tests restore a snapshot that way and compare it with the source.

### A new host

A host that is rebuilt finds the old snapshots when it uses the same `backrest_repo_uri`, `backrest_repo_password` and S3 keys: run the role, and the repository is listed with its snapshots. Keep `backrest_instance` as it was, or the snapshots of the old host are listed under another instance name.

## Gotchas

- **The repository password needs a copy outside the host and the vault.** Without it the snapshots cannot be read. Keep it where you can reach it when the whole infrastructure is gone. With it and the S3 keys, plain restic opens the repository too (`/var/lib/backrest/restic` with `RESTIC_PASSWORD` and the keys in its environment), which the role's tests prove.
- **Changing `backrest_repo_password` does not re-key the repository.** restic keeps the old password as the repository's key, and with a new value every backup fails until the repository has a key for it. Add the new password as a key with `restic key add` first, then change the variable.
- **`${...}` is refused in `backrest_repo_uri` and `backrest_repo_env`.** Backrest replaces it with one of its own environment variables before restic sees the value, so such a value would reach restic changed. The repository password reaches restic as written.
- **The plan in the UI shows only the dump directory.** The paths of the apps and `backrest_extra_paths` reach restic through `/var/lib/backrest/targets`, which `backrest-prepare` writes before each snapshot; a snapshot's file tree shows them all.
- **Plans changed in the UI are overwritten.** Every run of the role writes the configuration it computes, so a plan, a schedule or a retention edited in the UI is put back. Change the variables instead. Backrest's own state in `config.json` (the repository id and the sync identity) is kept.
- **A new app is backed up after the next role run.** The app joins the plan when the role runs. Until then, if it is installed but not yet in the plan, `backrest-prepare` fails the backup and says to run the playbook, so it never goes unnoticed.
- **A new `backrest_repo_uri` starts a new repository.** The role drops the old repository id and Backrest initialises the new one; snapshots of the old URI stay where they are.
- **Retention keeps one snapshot per day.** A second backup on the same day replaces the first in the daily bucket.
- **Secrets stay out of the output.** The tasks that handle the password, the S3 keys, the notify URL and `config.json` are `no_log`, and a failing one reports a fixed message.
- **The UI has no TLS of its own.** Keep `backrest_bind` on loopback or a private address, and reach it through an SSH tunnel or a private network.
- **An upgrade has no automatic rollback.** If the new binary of a `backrest_version` cannot start with the configuration, the service stays down and the run fails at its check of the service or of the web UI; set the previous version again to go back.
