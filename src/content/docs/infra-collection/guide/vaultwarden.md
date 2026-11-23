---
title: vaultwarden
description: The vaultwarden role runs Vaultwarden, a password vault for the official Bitwarden apps, in Docker Compose behind Traefik, with SQLite or PostgreSQL, an optional admin page, mail, push notifications and updates with a backup first.
sidebar:
  order: 32
---

The `vaultwarden` role runs [Vaultwarden](https://github.com/dani-garcia/vaultwarden), a password server that the official Bitwarden apps (browser extension, desktop, mobile and CLI) talk to, as one compose project in `vaultwarden_dir` (`/opt/vaultwarden`): Vaultwarden and, if you choose it, a PostgreSQL container. The images are pinned. The vault is reached only through [Traefik](/infra-collection/guide/traefik/); no HTTP port is published. The role installs on a new host, backs up before every update and rolls back on its own when an update fails. It is meant to run unattended, for example every night from a scheduler. A run with nothing to do changes nothing.

**Requires Docker.** Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself. The [`traefik`](/infra-collection/guide/traefik/) role (or a Traefik of your own with an external Docker network) must be there for the vault.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `vaultwarden_version` | pinned release | Vaultwarden tag, `X.Y.Z` without a `v`, 1.37.0 or newer; no `latest`, no `-alpine`. Newer than the installed version updates, older is refused. |
| `vaultwarden_hostname` | required | Host name Traefik routes to the vault; `vaultwarden_url` (`https://<hostname>`) is derived from it. |
| `vaultwarden_database` | `sqlite` | Where the vault lives, see [Database modes](#database-modes). |
| `vaultwarden_db_password` | required with PostgreSQL | Password of the PostgreSQL user. Keep it in a vault. |
| `vaultwarden_admin_token_hash` | `""` | Argon2id hash of the admin token; empty switches the admin page off, see [The admin page](#the-admin-page). |
| `vaultwarden_signups_allowed` | `false` | Open registration; while it is off, users join by invitation, see [The first user](#the-first-user). |
| `vaultwarden_smtp` | no mail | Mail for invitations, see [Mail](#mail). |
| `vaultwarden_push_installation_id`, `vaultwarden_push_installation_key` | `""` | Push notifications, see [Push notifications](#push-notifications). |
| `vaultwarden_traefik_middlewares`, `vaultwarden_traefik_admin_middlewares` | `[]` | Middlewares of the vault router and of the router of `/admin`, see [Proxy and TLS](#proxy-and-tls). |
| `vaultwarden_env` | `{}` | More settings for the Vaultwarden container. |
| `vaultwarden_backups_keep` | `3` | Backups kept before updates. |
| `vaultwarden_health_timeout` | `300` | Seconds to wait until Vaultwarden is healthy. |
| `vaultwarden_rollback_timeout` | `vaultwarden_health_timeout` | Seconds a rollback waits for the previous version. |

See the [variable reference](/infra-collection/reference/variables/#vaultwarden) for the full list.

```yaml
- hosts: vault
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.vaultwarden
      vars:
        vaultwarden_hostname: vault.example.test
        vaultwarden_smtp:
          host: smtp.example.test
          username: mailer
          password: "{{ vault_vaultwarden_smtp_password }}"
          from: vault@example.test
        vaultwarden_traefik_admin_middlewares: [office-only@file]
        vaultwarden_admin_token_hash: "{{ vault_vaultwarden_admin_token_hash }}"
```

This runs with the default SQLite database. The `vault_` variables are placeholders for values kept in an Ansible Vault. The admin token hash can be left out until you need the admin page.

Values of `vaultwarden_env` reach the container as text; YAML booleans become the strings `true` and `false`. Keys must be upper case (letters, digits and `_`) and values plain, not maps or lists. The role refuses, listing them in its message, the settings it sets itself (the domain, the database URL, the admin token, signups, invitations, the invitation organisation name, password hints, the data folder, the config and env files), every key that starts with `PUSH_`, `SMTP_` or `ROCKET_`, every key that ends in `_FILE`, and, naming it, a key without a value. Use `vaultwarden_env` for the rest, for example `LOG_LEVEL` or `SENDS_ALLOWED`.

The compose file holds no secret. The admin token's hash, the database URL, the database password of the PostgreSQL container, the SMTP password and the push key are written to files of mode `0600` in `<vaultwarden_dir>/secrets`, which the container reads, so they are neither in the compose file, in the output of a run nor in a process list. A changed setting restarts Vaultwarden, also a changed secret alone, which leaves the compose file as it is. A run that stopped before that restart leaves `restart-pending`, and the next run restarts it.

## Database modes

`vaultwarden_database` chooses where the vault lives:

| Mode | Where | Needs |
|---|---|---|
| `sqlite` (default) | A SQLite file in the data directory. | Nothing more. |
| `postgres` | A PostgreSQL container of the project, its data in `<vaultwarden_data_dir>/postgres`. | `vaultwarden_db_password`. The image `vaultwarden_postgres_image` (`docker.io/library/postgres:18`) must be PostgreSQL 18 or newer: older images keep the database on a volume of their own, outside `vaultwarden_data_dir`. |
| `postgres_external` | A PostgreSQL server of your own. | `vaultwarden_db_host` and `vaultwarden_db_password`; optionally `vaultwarden_db_port` (`5432`), `vaultwarden_db_name` and `vaultwarden_db_user` (both `vaultwarden`) and `vaultwarden_db_sslmode` (`disable`, `prefer` or `require`; default `prefer`). |

**The mode is fixed at install.** The role records it in `<vaultwarden_dir>/database-target` (for an external server also its host, port and database), and a run with another mode or another external database is refused, because Vaultwarden would start an empty vault there. The role does not move an installation from one mode to another.

An external server must be **PostgreSQL 15 or newer**, and `vaultwarden_db_user` must own the database. The role creates neither the database nor the user: create an empty database owned by the user (`CREATE DATABASE <name> OWNER <user>`) first. An install refuses a database that already holds tables. For dumps and restores the role runs the PostgreSQL client of the server's major, from the repository of `vaultwarden_postgres_image`, in a one-off container.

## The first user

**Registration is off** by default (`vaultwarden_signups_allowed: false`), and invitations are always on. Without mail, and with the admin page off, nobody can join. There are two ways to the first account:

- With the admin page on, open `https://vault.example.test/admin` and invite the first user. With mail ([Mail](#mail)), the invited person follows the link in the invitation mail; without mail, they register at the vault with the invited address.
- Or set `vaultwarden_signups_allowed: true` for one run, create your account in the Bitwarden app or the web vault, then set it back to `false` and run the role again. While it is `true`, anyone who reaches the vault can register.

`vaultwarden_invitation_org_name` (`Vaultwarden`) is the name shown in invitation mails.

## The admin page

The admin page is on only with `vaultwarden_admin_token_hash`: the Argon2id hash of a token that you choose. Make the hash with Vaultwarden's own tool, using the version you run:

```sh
docker run --rm -it vaultwarden/server:<version> /vaultwarden hash
```

It asks for the token twice and prints the hash (`$argon2id$...`). Keep the token in your password manager, and the hash in a vault:

```yaml
vaultwarden_admin_token_hash: "{{ vault_vaultwarden_admin_token_hash }}"
```

A plain token is refused: the value must be an Argon2id hash. With the hash empty, the admin page is off and no `/admin` router exists.

While the admin page is on, `/admin` is served by a router of its own, and the vault router does not serve it. `vaultwarden_traefik_admin_entrypoints` (default: those of the vault) and `vaultwarden_traefik_admin_middlewares` therefore decide alone who reaches it. Put an IP allowlist in `vaultwarden_traefik_admin_middlewares`, see [Proxy and TLS](#proxy-and-tls).

**Do not save settings on the admin page.** The first save writes `config.json` into the data, and Vaultwarden takes its values over every setting the role writes (the admin token, mail and its password, push among them). The role would no longer own those settings, so every run refuses while the file exists. The message names the file, lists the keys it holds (not their values, which can be secrets) and says what to do: move the settings you want to keep into the role's variables (mail, the admin token, push, signups) or `vaultwarden_env` (the other ones, in upper case: `log_level` is `LOG_LEVEL`), remove the file and run the role again. Saving settings on the admin page writes it again. Managing users there does not write it, so use the page for that.

## Mail

`vaultwarden_smtp` configures mail for invitations and verification. Mail is off while `host` is empty.

| Key | Default | Meaning |
|---|---|---|
| `host` | empty | SMTP server; empty sends no mail. |
| `port` | `587` | SMTP port. |
| `security` | `starttls` | `starttls`, `force_tls` (implicit TLS) or `off`. |
| `username`, `password` | empty | Login; an empty `username` sends without one, and a `username` needs a `password`. Keep the password in a vault. |
| `from` | empty | Sender address; required with a `host`. |
| `from_name` | `Vaultwarden` | Sender name. |

## Push notifications

Without push, the mobile apps learn about changes only when they are opened or refreshed. With it, Vaultwarden registers with Bitwarden's push relay, which wakes the apps.

1. Get an installation id and key at [bitwarden.com/host](https://bitwarden.com/host/), for the region you use.
2. Set `vaultwarden_push_installation_id` and `vaultwarden_push_installation_key` **both, or neither**, and `vaultwarden_push_region` (`us`, the default, or `eu`). The key goes into a vault.

```yaml
vaultwarden_push_installation_id: "{{ vault_vaultwarden_push_id }}"
vaultwarden_push_installation_key: "{{ vault_vaultwarden_push_key }}"
vaultwarden_push_region: eu
```

## Proxy and TLS

Vaultwarden joins the external Docker network `vaultwarden_traefik_network` (`proxy`) and carries the Traefik labels of **two routers** on `vaultwarden_hostname`:

| Router | Paths | Middlewares | Entrypoints | Priority |
|---|---|---|---|---|
| `<project>` (the vault) | everything else | `vaultwarden_traefik_middlewares` | `vaultwarden_traefik_entrypoints` | `vaultwarden_traefik_priority` (`100`) |
| `<project>-admin` | `/admin`, only with `vaultwarden_admin_token_hash` | `vaultwarden_traefik_admin_middlewares` | `vaultwarden_traefik_admin_entrypoints` | `vaultwarden_traefik_priority` + 1 |

Empty entrypoints use Traefik's default ones. The priority keeps both above catch-all routers such as the error-page routes of the `traefik` role. Traefik terminates TLS; plain HTTP stays on the compose networks. `vaultwarden_url` is the origin the clients see (without a path); it defaults to `https://<vaultwarden_hostname>`.

**Do not put a challenge middleware on the vault.** The Bitwarden apps and the browser extension call the API and the notification channel without a page and without a browser, and they have no way to solve a challenge. A middleware such as [Anubis](/infra-collection/guide/anubis/) that replaces unauthenticated answers with its own challenge page breaks every app and extension. Limit `/admin` with `vaultwarden_traefik_admin_middlewares` instead, and keep `vaultwarden_traefik_middlewares` for things the apps can pass, such as security headers.

## Data on a volume

`vaultwarden_data_dir` holds `vaultwarden` (Vaultwarden's `/data`: attachments, icons, keys and, with SQLite, the database), with `postgres` the PostgreSQL data, and the `backups` of updates. It can be the mountpoint of a block volume that you mount with `base_mounts` of the [`base`](/infra-collection/guide/base/) role:

```yaml
base_mounts:
  - src: /dev/disk/by-id/scsi-0HC_Volume_12345678
    path: /srv/vaultwarden
vaultwarden_data_dir: /srv/vaultwarden
vaultwarden_data_dir_mountpoint: true
```

Only an install creates the subdirectories, and the containers bind them without creating a missing one, so a volume that is not mounted keeps the containers from starting instead of starting an empty vault. A run that finds the installation without its data fails in every state and creates nothing. With `vaultwarden_data_dir_mountpoint: true`, every run first fails unless `vaultwarden_data_dir` is a mountpoint. A path with a comma is refused.

## States

Each run reads the host and picks one state: install (nothing there yet), update (`vaultwarden_version` is newer than the installed one), reconfigure (same version, but the compose file or a secret differs) or noop. Every run checks that Vaultwarden is healthy and reads its database (the tables it needs for a login and for the vault), so a scheduler notices a vault that is up but cannot read its data. The role refuses, before it changes anything, a `vaultwarden_version` older than the installed one or older than 1.37.0, a different database mode or external database, and a `vaultwarden_postgres_image` older than 18 with `postgres`.

## Updates

A newer `vaultwarden_version` is an update; an older one is refused, because Vaultwarden cannot migrate its database down. The role stops Vaultwarden and takes a backup in `<vaultwarden_data_dir>/backups/<time>-<from>-to-<to>/` before the new version starts:

- the compose file and the secrets;
- the data (`vaultwarden`), without the icon cache;
- with `postgres` or `postgres_external`, a dump of the database.

Then the new version starts and must be healthy within `vaultwarden_health_timeout` seconds, including a read of its database. The newest `vaultwarden_backups_keep` backups are kept.

### The marker of a failed update

A failed update is rolled back to the backup (with PostgreSQL the database is emptied and loaded from the dump) and the run fails. The role writes `update-failed` into `vaultwarden_dir`, which keeps it from trying that version again. Remove the file to retry, or pin another version. The data of the failed attempt stays in `<backup>-failed`. `vaultwarden_rollback_timeout` bounds the wait for the previous version.

When the rollback fails too, `update-failed` blocks every version, and the message says how to put the backup back by hand.

### A run that stopped during an update

A run that was killed or lost its connection leaves `update-in-progress` in `vaultwarden_dir`:

- **Stopped during the backup.** Nothing had changed yet. The next run removes the partial backup and updates.
- **Stopped after the backup.** Every run refuses and changes nothing. The message names both versions and the backup. Vaultwarden may be stopped, running the new version or half migrated, so look at it first, then choose:
  - Restore: set `vaultwarden_restore_interrupted: true` for one run. The role restores the backup and runs the previous version again. The run ends there; the next run, without the variable, tries the update again.
  - Or keep Vaultwarden as it is: check that it works, remove the marker (`rm <vaultwarden_dir>/update-in-progress`) and run the role again.

`vaultwarden_restore_interrupted` is refused when there is no such update. Remove it after the run.

### A failed install

A failed install leaves `install-incomplete`, and every later run refuses until you remove the partial installation. The message lists exactly what to remove (check first that nothing in it is worth keeping), then run the role again.

## Backups

The backups before updates are on the data volume and are no replacement for scheduled, offsite backups, which are yours to set up. To back the vault up from a scheduler such as the [`backrest`](/infra-collection/guide/backrest/) role:

- **SQLite:** `<vaultwarden_data_dir>/vaultwarden`, which holds the database, the attachments and the keys. Copying the live database file can give an inconsistent copy, so first let Vaultwarden write a consistent one: run `docker compose exec vaultwarden /vaultwarden backup` in `<vaultwarden_dir>` before the scheduled backup of the data directory. It writes `db_<date>_<time>.sqlite3` (for example `db_20261120_162543.sqlite3`) next to the database in `<vaultwarden_data_dir>/vaultwarden`, and prints the name. The copies pile up there, so remove old ones.
- **PostgreSQL:** a dump of the database, plus `<vaultwarden_data_dir>/vaultwarden` for the attachments and keys. Do not back up the files of `<vaultwarden_data_dir>/postgres` of a running database.
- `<vaultwarden_dir>/secrets`, which holds what is not in the data: the admin token's hash, the database URL and password, the SMTP password and the push key. `compose.yaml` holds no secret and is written by the role.

A backup that stays on the host is lost with it, so keep a copy outside it.

## Gotchas

- **Pin the exact release.** An update goes through the backup and the rollback above.
- **No downgrades.** A `vaultwarden_version` older than the installed one is refused before any change.
- **The database mode is for life.** Changing it, or the external server or database, is refused; decide before the first install.
- **Do not save settings on the admin page.** See [The admin page](#the-admin-page).
- **No challenge middleware on the vault.** See [Proxy and TLS](#proxy-and-tls).
- **Backups before updates are not offsite backups.** See [Backups](#backups).
