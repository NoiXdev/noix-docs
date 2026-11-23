---
title: tandoor
description: The tandoor role runs Tandoor Recipes 2 with PostgreSQL in Docker Compose behind Traefik, with local or S3 media, invite-only users, and updates with a dump and a media copy first.
sidebar:
  order: 26
---

The `tandoor` role runs [Tandoor Recipes](https://docs.tandoor.dev/) 2 as one compose project in `tandoor_dir` (`/opt/tandoor`): Tandoor (the image's own nginx and Django) and PostgreSQL. Both images are pinned. The web UI is reached only through [Traefik](/infra-collection/guide/traefik/); no HTTP port is published. The role installs on a new host, updates with a database dump and a copy of the local media first and rolls back on its own when an update fails. It is meant to run unattended, for example every night from a scheduler. A run with nothing to do changes nothing.

**Requires Docker.** Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself. The [`traefik`](/infra-collection/guide/traefik/) role (or a Traefik of your own with an external Docker network) must be there for the web UI.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `tandoor_version` | pinned release | Tandoor tag, `X.Y.Z` without a `v`. The major must be 2. Newer than the installed version updates, older is refused. |
| `tandoor_hostname` | required | Host name of both Traefik routers; `tandoor_url` (`https://<hostname>`) is derived from it. |
| `tandoor_secret_key` | required | Django secret key, at least 32 characters. Keep it in a vault. |
| `tandoor_db_password` | required | Password of the PostgreSQL user. Keep it in a vault. To change it later, see [Changing the database password](#changing-the-database-password). |
| `tandoor_admin_user`, `tandoor_admin_password`, `tandoor_admin_email` | empty | First admin. All three are needed for a fresh install only. Keep the password in a vault. |
| `tandoor_dir` | `/opt/tandoor` | Directory of the compose project. Its basename is the project name. |
| `tandoor_data_dir` | `<tandoor_dir>/data` | The data. Can be a mountpoint of its own, see [Data on a volume](#data-on-a-volume). |
| `tandoor_data_dir_mountpoint` | `false` | Fail every run unless `tandoor_data_dir` is a mountpoint. |
| `tandoor_email` | mail off | SMTP for invites and password resets, see [Users and e-mail](#users-and-e-mail). |
| `tandoor_s3` | local media | Media in an S3 bucket, see [Media: local or S3](#media-local-or-s3). |
| `tandoor_traefik_middlewares`, `tandoor_traefik_api_middlewares` | `[]` | Middlewares of the pages router and of the API router, see [Proxy and TLS](#proxy-and-tls). |
| `tandoor_trusted_proxy_count` | `1` | Proxies in front of Tandoor that add to `X-Forwarded-For`. |
| `tandoor_env` | `{}` | More settings for the Tandoor container. |
| `tandoor_dumps_keep` | `3` | Backups kept before updates. |
| `tandoor_health_timeout` | `300` | Seconds to wait for Tandoor and the database to become healthy. |
| `tandoor_rollback_timeout` | `tandoor_health_timeout` | Seconds a rollback waits for the previous version and its database. |

See the [variable reference](/infra-collection/reference/variables/#tandoor) for the full list.

```yaml
- hosts: recipes
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.tandoor
      vars:
        tandoor_hostname: recipes.example.test
        tandoor_secret_key: "{{ vault_tandoor_secret_key }}"
        tandoor_db_password: "{{ vault_tandoor_db_password }}"
        tandoor_admin_user: admin
        tandoor_admin_password: "{{ vault_tandoor_admin_password }}"
        tandoor_admin_email: admin@example.test
        tandoor_email:
          host: smtp.example.test
          user: mailer
          password: "{{ vault_tandoor_smtp_password }}"
          from: recipes@example.test
        tandoor_env:
          TZ: Europe/Berlin
```

The compose file is `compose.yaml` in `tandoor_dir` with mode `0600`, because it holds the secret key and the passwords. Values reach the containers verbatim, a `$` included. `tandoor_env` takes any other setting of the Tandoor container; `true` and `false` become `1` and `0`. A key without a value (`KEY:` in YAML, which is null) is refused, naming the key, because it would reach Tandoor as the text `None`; write `''` for an empty value. The role refuses, naming the key, the settings it sets itself: the secret key, the database (`DB_ENGINE`, `DATABASE_URL`, every `POSTGRES_*`), `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `ENABLE_SIGNUP`, the media and static paths, the port, `ALLAUTH_TRUSTED_PROXY_COUNT`, `DEFAULT_FROM_EMAIL` and every `EMAIL_*` and `S3_*` key. `DATABASE_URL` and `SECRET_KEY_FILE` are on that list because either would override the database or the secret key the role configures.

## States

Each run reads the host and picks one state:

| State | When | What the role does |
|---|---|---|
| install | There is no compose file and none of the data subdirectories | Creates the layout, starts the stack, waits for it to be healthy, then creates the first admin and the admin's first space. |
| update | `tandoor_version` is newer than the installed version | Backs up, starts the new version and checks it. See [Updates](#updates). |
| reconfigure | Same version, but the compose file (or, with S3, the secret file, or the key the Tandoor container was started with) differs from what the role writes | Writes the files, brings the stack to the compose file and checks health. It takes no backup: the version and so the schema stay. |
| noop | Nothing differs | Starts and restarts nothing. |

A noop run still fails when a container is not running or Tandoor and the database are not both healthy within `tandoor_health_timeout` seconds, so a scheduler notices a dead Tandoor. It starts nothing itself; start the project with `docker compose up -d` in `tandoor_dir`.

The role refuses, before it changes anything:

- a `tandoor_version` older than the installed one (Tandoor cannot migrate its database down) or with another major than 2;
- a `tandoor_postgres_image` older than PostgreSQL 18. From 18 on the image keeps its cluster below `/var/lib/postgresql`, which the role binds to `tandoor_data_dir/postgres`; older images declare the volume `/var/lib/postgresql/data`, so Docker would put the database on an anonymous volume outside `tandoor_data_dir`, and `docker compose down -v` would take the recipes with it;
- a `tandoor_postgres_image` whose major differs from the database's: a new major does not read the old cluster, so set the image back or upgrade the cluster first. The role does no PostgreSQL major upgrades;
- left-over data without a compose file: it does not install over it;
- a switch between local media and S3, see [Media: local or S3](#media-local-or-s3);
- a `tandoor_db_password` that the database does not take, see [Changing the database password](#changing-the-database-password);
- a compose file that is not YAML. The message names the file but not the parser's error, which could quote a line of the file and with it a secret; `docker compose config --quiet` in `tandoor_dir` shows the error;
- a missing `tandoor_secret_key`, `tandoor_db_password`, `tandoor_hostname` or first admin (fresh install), and a `tandoor_env` that holds a key the role owns or a key without a value.

### Changing the database password

PostgreSQL takes the password from the compose file only when it creates the database. A new `tandoor_db_password` alone would reach Tandoor but not the database, and Tandoor could not log in. So when `tandoor_db_password` differs from the password in the compose file, the role asks the database whether it takes the new one, and if it does not, refuses before it changes anything. To change the password:

1. Set it in the database first: in `tandoor_dir`, run `docker compose exec db psql -U tandoor -d postgres` and enter `\password tandoor` (an `ALTER USER tandoor PASSWORD` that keeps the password off the command line and out of the shell history).
2. Put the same password into `tandoor_db_password` and run the role. The run is a reconfigure that recreates both containers with the new password.

## Users and e-mail

**Registration is always off** (`ENABLE_SIGNUP` is set to `0` and cannot be changed through `tandoor_env`). Users join through Tandoor's invite links, which an admin creates in the web UI.

The first admin exists once the install finishes: the role creates the user with `manage.py createsuperuser` and then creates the admin's first space with Tandoor's own helper, because a user without a space gets errors from most API calls and the web UI cannot start. There is nothing to set up on the first login. The admin's password reaches the container through stdin, not on a command line, in the environment of a task or in the output, even at `-vvv`. The three `tandoor_admin_*` variables are used on a fresh install only; later changes go through Tandoor.

`tandoor_email` configures SMTP for invite and password reset mails. Mail is off while `host` is empty.

| Key | Default | Meaning |
|---|---|---|
| `host` | empty | SMTP server; empty turns mail off. |
| `port` | `587` | SMTP port. |
| `user`, `password` | empty | Login; an empty `user` sends without one. Keep the password in a vault. |
| `tls` | `true` | STARTTLS. |
| `ssl` | `false` | Implicit TLS. `tls` and `ssl` cannot both be on. |
| `from` | empty | Sender address; required with a `host`. |

## Media: local or S3

By default the media (recipe images and files) are stored in `tandoor_data_dir/mediafiles`, and Traefik serves them through the API router. With `tandoor_s3.access_key` set, they go to an S3 bucket instead and `tandoor_data_dir/mediafiles` does not exist.

```yaml
tandoor_s3:
  access_key: "{{ vault_tandoor_s3_access_key }}"
  secret_key: "{{ vault_tandoor_s3_secret_key }}"
  bucket: recipes
  endpoint: https://s3.example.test
  region: eu-1
```

- **`access_key` turns S3 on**, and `secret_key` and `bucket` are then required. `endpoint` is the URL of an S3-compatible service (empty for AWS), `region` the region, `querystring_auth` (`true`) signs the media URLs and `custom_domain` serves them from another host than the endpoint. Setting `secret_key`, `bucket`, `endpoint`, `region` or `custom_domain` without an `access_key` is refused, because the media would silently stay local.
- **The secret key is not in the compose file.** The role writes it to `s3-secret` in `tandoor_dir` (mode `0600`) and the container reads it from there, so it is neither in `compose.yaml` nor in `docker inspect`. Docker keeps a bind-mounted single file as it was when the container started, so **a new secret key recreates the Tandoor container**, with a short downtime; the database keeps running. The Tandoor container carries a label with a hash of the key (salted with `tandoor_secret_key`, so it does not reveal the key): a run after a failed start, which left the container with the old key, sees the difference and recreates it.
- **The media mode is fixed at install.** The compose file records it. A run that would switch between local media and S3 is refused before any change, because the files would stay behind in the old place. Run the role with the `tandoor_s3` of the installation; moving media between the two is yours to do.
- **The role neither creates the bucket nor backs it up.** Create the bucket first. The backup before an update holds no media in this mode, and it does not hold `s3-secret` either.
- With S3, `/media/` is not routed to Tandoor at all: the browser fetches the media from the bucket (or `custom_domain`).

## Data on a volume

`tandoor_data_dir` holds the subdirectories `postgres` and, without S3, `mediafiles`, and the `backups` of updates. It can be the mountpoint of a block volume that you mount with `base_mounts` of the [`base`](/infra-collection/guide/base/) role:

```yaml
base_mounts:
  - src: /dev/disk/by-id/scsi-0HC_Volume_12345678
    path: /srv/tandoor
tandoor_data_dir: /srv/tandoor
tandoor_data_dir_mountpoint: true
```

Only an install creates the subdirectories, and the containers bind them without creating a missing one. A volume that is not mounted after a reboot (`nofail`) therefore keeps the containers from starting; Docker does not make an empty database. A run that finds the compose file but not `postgres` (and, with local media, `mediafiles`) fails in every state, creates nothing and tells you to mount the volume and run again.

- With `tandoor_data_dir_mountpoint: true`, every run first fails unless `tandoor_data_dir` is a mountpoint, so an install never writes onto an empty mountpoint directory of the root disk.

**Backups of the server do not cover volumes.** Hetzner's server backups and snapshots, for example, do not include volumes. The role's dumps lie in `backups/` on the same volume as the data, so they protect against a failed update, not against losing the volume. Back the data up separately.

### A failed install

While an install runs, the role keeps a marker `install-incomplete` in `tandoor_dir`. It is removed when the first admin and its space exist. After a failure the marker stays and every later run refuses and changes nothing, because the database may be half filled. A failed install stops the stack and deletes nothing. The failure message says what to remove to start over:

- First check that nothing in the installation is worth keeping.
- Run `docker compose down` in `tandoor_dir` (only if the compose file exists).
- Remove the compose file `compose.yaml`, with S3 also `s3-secret`, and the marker `install-incomplete` in `tandoor_dir`, and the subdirectories `postgres` (and `mediafiles`) of `tandoor_data_dir`. Only these.
- Run the role again.

## Updates

Raise `tandoor_version` and run the role. Tandoor migrates its database schema on start, so the role takes a backup before the new version starts. For an update it:

1. Pulls the new image. A failed pull changes nothing.
2. Stops the web container, so nothing writes during the backup.
3. Makes the backup `backups/<UTC time>-<installed version>/` in `tandoor_data_dir` (mode `0700`): `tandoor.dump` (`pg_dump -Fc`, read back in full to check it), `mediafiles/` (with local media only: a copy made of hard links, which costs inodes but no space on the same filesystem) and the compose file it ran with. The hard links hold because Tandoor writes media only as new files. The backup is made below a `.partial` name and renamed when complete.
4. Writes the new files, starts the stack and waits up to `tandoor_health_timeout` seconds for Tandoor and the database to be healthy.
5. Removes the oldest backups so that the newest `tandoor_dumps_keep` remain.

After the containers are healthy, the role checks that Tandoor can use its database: `manage.py migrate --check` and a read of the spaces run in the web container, each bounded by what is left of `tandoor_health_timeout` (`tandoor_rollback_timeout` in a rollback), but at least 10 seconds. An update whose new release starts healthy while a migration is not applied counts as failed and is rolled back. A run without changes fails the same way while the database does not answer, so a broken database stays red instead of passing on running containers.

A failure before the backup is complete removes the partial backup, starts the installed version again and fails; nothing else changed: the role removes `update-in-progress` again and writes no `update-failed`.

**Leftover `.partial` and `-failed` directories in `backups/` are never pruned.** Only complete backups, named by time and version, are. A `.partial` directory is left when a run was killed in the middle of a backup. With the marker of that update (step `backup`, see [An update that did not finish](#an-update-that-did-not-finish)), the next run that gets past its checks removes it; one without the marker, left by a version of the collection before `update-in-progress`, stays: look at it and remove it by hand (`rm -rf`). `<backup>-failed` is described below.

### Rollback

When the update fails after the backup, the role:

1. Stops the web container and puts the previous compose file (and, with S3, the previous secret file) back.
2. Starts the previous database, drops and recreates the database empty and loads the dump (not `--clean`, so tables the new version added do not survive).
3. With local media, moves what the failed attempt left in `mediafiles/` to `backups/<backup>-failed/mediafiles/` and puts the backup's media in its place (as hard links again), entry by entry: `mediafiles/` itself never goes missing, so a rollback or restore stopped there can simply be run again. A move that fails stops it before the backup's copy is put in place, so nothing of the failed attempt is lost; the rollback then fails as described below. Media in S3 stay as they are.
4. Starts the previous stack and waits up to `tandoor_rollback_timeout` seconds for it to be healthy. The default is `tandoor_health_timeout`; raise it when the previous version boots slowly.

The run then fails with "update to X failed, rolled back to Y". If the rollback fails too, the message names the backup and the steps to restore by hand.

**`<backup>-failed` directories are never pruned.** They hold the media of the failed attempt. Look at them, then remove them by hand once you do not need them.

### The marker of a failed update

A failed update writes `update-failed` in `tandoor_dir`. It is YAML with `failed_version`, `rolled_back_to` (empty when the rollback failed), `backup`, `time` and, when the rollback failed, `restore_error`. While the marker names the pinned version, every run fails before it changes anything, so a nightly run does not try the same broken update again. To go on:

- Pin another version. The first successful run with it removes the marker.
- Or remove the marker (`rm <tandoor_dir>/update-failed`) to try the same version again, once the cause is fixed.

**A marker whose rollback failed too blocks every version.** With an empty `rolled_back_to`, the database may be empty or half restored, and any version would take a fresh backup of that state and remove the marker, the last pointer to the real backup. The role therefore refuses every `tandoor_version`, an older one too (this refusal comes before the downgrade refusal), and changes nothing. Its message names the backup and the steps. Restore by hand from the named backup: stop the web container, put the backup's `compose.yaml` back, recreate the database and load `tandoor.dump` with `pg_restore`, with local media put `mediafiles/` back from the backup, then start the stack with `docker compose up -d`. With S3, the backup does not hold `s3-secret`: if the update changed `tandoor_s3.secret_key`, put the previous key back into it. When Tandoor runs again, check it and remove the marker. A marker that is not YAML stops the run too.

### An update that did not finish

From its first change until it is healthy or rolled back, an update keeps a marker `update-in-progress` in `tandoor_dir`. It is YAML (root, mode `0600`) with `from_version`, `to_version`, `step` (`backup` or `update`), `backup` (once the step is `update`) and `time`. It comes with a copy of the compose file from before the update (`update-in-progress.compose.yaml`) and, with S3, a copy of the secret file (`update-in-progress.s3-secret`). The copies hold secrets, so they are readable by root only; all of these files are removed when the update is healthy or rolled back, the marker first: a run stopped in between leaves only copies, which the next run removes.

A run that was killed or lost its connection leaves the marker behind, and the next run does not take the half-done update for a finished one:

- **The step is `backup`.** Nothing but the backup was touched. The next run removes the partial backup and the marker, then goes on as any run does: it updates only while `tandoor_version` is still newer than the installed version.
- **The step is `update`.** Every later run refuses and changes nothing. Its message names both versions and the backup. Tandoor may be stopped, running the new version or half migrated, so look at it first, then choose:
  - Restore: set `tandoor_restore_interrupted: true` for one run. The role restores the backup and puts back the files from before the update: the compose file and, with S3, the secret file, then the database and, with local media, `mediafiles/` from the backup; media in S3 stay as they are. The run ends there and does not try the update again; the next run, without the variable, does.
  - Or keep Tandoor as it is: check that it works, remove the marker (`rm <tandoor_dir>/update-in-progress`) and run the role again.

If the restored stack is not healthy, the role writes `update-failed` as a failed rollback does and fails, see [The marker of a failed update](#the-marker-of-a-failed-update). A restore that finds a `<backup>-failed` directory of an earlier rollback of the same backup keeps it and moves what it finds now to `<backup>-failed-<UTC time>`. The media of the failed attempt are in `<backup>-failed`. A healthy restore is a successful run, so it also removes an `update-failed` of another version, as the first successful run does.

`tandoor_restore_interrupted` is for one run: remove it after the run. It is refused when there is no interrupted update, and so is a marker that is not YAML, lacks its keys or cannot be read, and a restore whose copies or dump are missing; the message names the file. If `update-failed` stands beside `update-in-progress` and both name the same backup (a rollback that stopped after it wrote the first), the role removes `update-in-progress` and its copies, and `update-failed` decides. A run that another check refuses (another PostgreSQL major, say) leaves both files as they are; the first run that gets past its checks removes `update-in-progress`. With `tandoor_restore_interrupted` set, a refusal of an `update-failed` says that the variable does not apply while that file stands, and what to do: beside the marker of the same backup there is nothing left to restore, so remove the variable; beside a marker of another backup, deal with `update-failed` first, then run the role again with the variable. An `update-failed` of another backup is left from an earlier update that was rolled back; the role then handles `update-in-progress` as described above, so a marker with step `update` is still refused, or restored with `tandoor_restore_interrupted`.

## Proxy and TLS

Tandoor joins the external Docker network `tandoor_traefik_network` (`proxy`) and carries the Traefik labels of **two routers** on `tandoor_hostname`:

| Router | Paths | Middlewares | Priority |
|---|---|---|---|
| `<project>` (the pages) | everything else | `tandoor_traefik_middlewares` | `tandoor_traefik_priority` (`100`) |
| `<project>-api` | `/api/`, `/_allauth/` and, with local media, `/media/` | `tandoor_traefik_api_middlewares` | `tandoor_traefik_priority` + 1 |

`tandoor_traefik_entrypoints` selects the entrypoints of both (empty uses Traefik's default ones). The priority keeps both above catch-all routers such as the error-page routes of the `traefik` role. Traefik terminates TLS; plain HTTP stays on the compose networks.

**Why two routers.** The web UI and the apps call these paths without a page: `/api/` is the REST API, `/_allauth/` is Tandoor's login, signup, session and app token interface (the 2.x web UI logs in through it; there is no `/api-token-auth/`), and `/media/` serves the local images. Without a session they answer with 401 or 403, as they should. A challenge middleware such as [Anubis](/infra-collection/guide/anubis/) replaces such answers with its own challenge page, which breaks the UI and every app. Put `anubis@file` on `tandoor_traefik_middlewares` (the pages) and leave `tandoor_traefik_api_middlewares` empty; `/_allauth/` in particular must stay out of Anubis, because the single-page UI reads its 401 to find out that nobody is logged in.

```yaml
tandoor_traefik_middlewares: [anubis@file]
```

### Client address and the login rate limit

`tandoor_trusted_proxy_count` (default `1`, one Traefik) tells Tandoor how many proxies add to `X-Forwarded-For`; it sets the client address that its login, signup and password reset rate limits use. The image has an nginx of its own in front of Django, which adds one more. The role counts it, setting `ALLAUTH_TRUSTED_PROXY_COUNT` to `tandoor_trusted_proxy_count` plus 1, so you give the number of proxies you run. Without it, Tandoor would see the address of the proxy for every visitor, and everyone would share one login rate limit (three logins a minute, site-wide). Raise the variable when another proxy sits in front of Traefik.

## Gotchas

- **Pin the exact release.** The major must be 2; an update goes through the dump and the rollback above.
- **No downgrades and no PostgreSQL major change.** Both are refused before any change, and so is a PostgreSQL image older than 18.
- **Dumps are not offsite backups.** The role backs up before updates only, on the data volume. Scheduled and offsite backups are yours to set up; with S3, the bucket is yours to back up.
- **The first admin is created once.** The `tandoor_admin_*` variables are used on a fresh install only.
- **A changed S3 secret key restarts Tandoor.** The Tandoor container is recreated; the database keeps running.
- **A new database password goes into the database first.** See [Changing the database password](#changing-the-database-password).
- **Media mode is for life.** Local to S3 or back is refused; decide before the first install.
