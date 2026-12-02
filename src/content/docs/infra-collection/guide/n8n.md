---
title: n8n
description: The n8n role runs n8n 2 with PostgreSQL in Docker Compose behind Traefik, in normal or queue mode, with the owner and the encryption key from variables and updates with a dump and a copy of the n8n home first.
sidebar:
  order: 29
---

The `n8n` role runs [n8n](https://docs.n8n.io/) 2 as one compose project in `n8n_dir` (`/opt/n8n`): n8n and PostgreSQL and, in queue mode, Valkey and the workers. All images are pinned. The editor and the webhooks are reached only through [Traefik](/infra-collection/guide/traefik/); no HTTP port is published. The role installs on a new host, updates with a database dump and a copy of the n8n home first and rolls back on its own when an update fails. It is meant to run unattended, for example every night from a scheduler. A run with nothing to do changes nothing.

**Requires Docker.** Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself. Before it changes anything, the role checks for the `docker` CLI, the compose plugin and a daemon that answers; if one is missing it stops with `Docker is not installed or not running on <host>` and the reason. It never installs Docker itself. The [`traefik`](/infra-collection/guide/traefik/) role (or a Traefik of your own with an external Docker network) must be there for the editor and the webhooks.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `n8n_version` | pinned release | n8n tag, `X.Y.Z` without a `v`. The major must be 2, and 2.17.0 or newer. Newer than the installed version updates, older is refused. |
| `n8n_hostname` | required | Host name of both Traefik routers; `n8n_url` (`https://<hostname>`) is derived from it. |
| `n8n_encryption_key` | required | `N8N_ENCRYPTION_KEY`. Keep it in a vault **and back it up**, see [The encryption key](#the-encryption-key). |
| `n8n_db_password` | required | Password of the PostgreSQL user. Keep it in a vault. To change it later, see [Changing the database password](#changing-the-database-password). |
| `n8n_owner_email`, `n8n_owner_first_name`, `n8n_owner_last_name`, `n8n_owner_password` | required | The owner, on every run, see [The owner](#the-owner). Keep the password in a vault. |
| `n8n_workers` | `0` | `0` runs n8n in its normal mode, `1` or more in queue mode, see [Normal and queue mode](#normal-and-queue-mode). |
| `n8n_dir` | `/opt/n8n` | Directory of the compose project. Its basename is the project name. |
| `n8n_data_dir` | `<n8n_dir>/data` | The data. Can be a mountpoint of its own, see [Data on a volume](#data-on-a-volume). |
| `n8n_data_dir_mountpoint` | `false` | Fail every run unless `n8n_data_dir` is a mountpoint. |
| `n8n_traefik_middlewares`, `n8n_traefik_webhook_middlewares` | `[]` | Middlewares of the UI router and of the public router, see [Proxy and TLS](#proxy-and-tls). |
| `n8n_traefik_public_api` | `false` | Put n8n's public API (`/api/v1/`) on the public router. |
| `n8n_env` | `{}` | More settings for the n8n containers. `N8N_PROXY_HOPS` defaults to `1`, `N8N_RESTRICT_FILE_ACCESS_TO` to `/files`. |
| `n8n_runners`, `n8n_runners_auth_token` | `false`, none | Run the Code nodes in external task runners; Python needs them, see [Task runners](#task-runners). |
| `n8n_dumps_keep` | `3` | Backups kept before updates. |
| `n8n_health_timeout` | `300` | Seconds to wait for n8n, its workers, Valkey and the database to become healthy. |
| `n8n_rollback_timeout` | `n8n_health_timeout` | Seconds a rollback waits for the previous version and its database. |

See the [variable reference](/infra-collection/reference/variables/#n8n) for the full list.

```yaml
- hosts: automation
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.n8n
      vars:
        n8n_hostname: n8n.example.test
        n8n_encryption_key: "{{ vault_n8n_encryption_key }}"
        n8n_db_password: "{{ vault_n8n_db_password }}"
        n8n_owner_email: owner@example.test
        n8n_owner_first_name: Ada
        n8n_owner_last_name: Admin
        n8n_owner_password: "{{ vault_n8n_owner_password }}"
        n8n_traefik_middlewares: [office-only@file]
        n8n_env:
          GENERIC_TIMEZONE: Europe/Berlin
```

The compose file is `compose.yaml` in `n8n_dir` with mode `0600`, because it holds the encryption key, the database password and the owner's password hash. Values reach the containers verbatim, a `$` included. `n8n_env` takes any other setting of the n8n containers (the main instance and the workers share them); `true` and `false` become `true` and `false`. The role refuses, naming the key, the settings it sets itself: `EXECUTIONS_MODE`, `N8N_ENCRYPTION_KEY`, `N8N_HOST`, `N8N_PROTOCOL`, `N8N_PORT`, `N8N_PATH`, `WEBHOOK_URL`, `N8N_USER_FOLDER` and every key that starts with `DB_`, `QUEUE_`, `N8N_INSTANCE_OWNER_` or `N8N_ENDPOINT_` (the endpoint settings would move the paths that the routers and the health check expect). Use the role's variables for them. A key without a value (`KEY:` in YAML, which is null) is refused too, because it would reach n8n as the text `None`; write `''` for an empty value. The role sets `N8N_PROXY_HOPS` to `1` (Traefik adds one entry to `X-Forwarded-For`, which n8n's rate limits read the client address from); set it in `n8n_env` when more proxies are in front. It also sets `N8N_RESTRICT_FILE_ACCESS_TO` to `/files`, see [Data on a volume](#data-on-a-volume).

## States

Each run reads the host and picks one state:

| State | When | What the role does |
|---|---|---|
| install | There is no compose file | Creates the layout (data subdirectories that exist are reused), writes the key's fingerprint, starts the stack and waits for it to be healthy. n8n creates the owner on its first start. |
| update | `n8n_version` is newer than the installed version | Backs up, starts the new version and checks it. See [Updates](#updates). |
| reconfigure | Same version, but the compose file differs from what the role writes | Writes the file and brings the stack to it. It takes no backup: the version and so the schema stay. |
| noop | Nothing differs | Starts and restarts nothing. |

A noop run still fails when a container is not running or n8n, its workers, Valkey and the database are not all healthy within `n8n_health_timeout` seconds, so a scheduler notices a dead n8n. It starts nothing itself; start the project with `docker compose up -d` in `n8n_dir`. The health check is n8n's readiness (`/healthz/readiness`), which answers only while n8n is connected to its migrated database, so an update that breaks the database is noticed and rolled back. On a worker it needs Valkey too.

The role refuses, before it changes anything:

- an installation without its data subdirectories or, with `n8n_data_dir_mountpoint`, a data directory that is not a mountpoint (checked first, see [Data on a volume](#data-on-a-volume));
- a marker of a failed update, see [The marker of a failed update](#the-marker-of-a-failed-update), and a marker or a compose file that is not YAML;
- an `n8n_version` older than the installed one (n8n cannot migrate its database down), with another major than 2 or older than 2.17.0;
- an `n8n_postgres_image` older than PostgreSQL 18. From 18 on the image keeps its cluster below `/var/lib/postgresql`, which the role binds to `n8n_data_dir/postgres`; older images declare the volume `/var/lib/postgresql/data`, so Docker would put the database on an anonymous volume outside `n8n_data_dir`;
- an `n8n_postgres_image` whose major differs from the database's: a new major does not read the old cluster, so set the image back or upgrade the cluster first. The role does no PostgreSQL major upgrades;
- another `n8n_encryption_key` than the installation's, see [The encryption key](#the-encryption-key);
- an `n8n_db_password` that the database does not take, see [Changing the database password](#changing-the-database-password);
- an install that did not complete (the `install-incomplete` marker), see [A failed install](#a-failed-install);
- a compose file that is not YAML. The message names the file but not the parser's error, which could quote a line of the file and with it a secret; `docker compose config --quiet` in `n8n_dir` shows the error;
- a missing `n8n_hostname`, `n8n_encryption_key`, `n8n_db_password` or owner setting, and an `n8n_env` that holds a key the role owns or a key without a value.

## The owner

The owner is set from variables, and the variables are the source of truth. The role passes `n8n_owner_email`, `n8n_owner_first_name`, `n8n_owner_last_name` and a bcrypt hash of `n8n_owner_password` to n8n (`N8N_INSTANCE_OWNER_*`, which n8n 2.17 introduced), and n8n applies them on every start. It also **locks the owner in the UI**: the account's e-mail address, name and password cannot be changed there. To rotate the password, change `n8n_owner_password` and run the role; the run is a reconfigure that recreates n8n with the new hash, and the old password stops working. All four settings are required on every run, so the compose file always matches the variables.

The role does not need a bcrypt library on the controller: it computes the hash in the n8n image on the target, with the same bcrypt implementation n8n checks logins with. The password and the encryption key reach that container through stdin, not on a command line, in the environment of a task or in the output, even at `-vvv`, and the container has no network. The hash is salted from the encryption key only, so it changes when the password does and not on every run (the compose file does not change on a run without changes), and nobody who can read the compose file can test password guesses faster than bcrypt allows. An update makes the hash in the new image once it is healthy; if that fails, the update is rolled back (a release that moves the implementation would otherwise only show at the next run).

## The encryption key

`n8n_encryption_key` encrypts the credentials stored in the database. **Back it up:** without it, every credential in n8n is lost, and neither the database dump nor a copy of the n8n home helps. Keep it in a vault that is backed up separately from the server.

An installation keeps the key it was made with. At install the role writes the sha256 of the key to `encryption-key.sha256` in `n8n_dir` (mode `0600`), and every later run compares `n8n_encryption_key` with it:

- **A different key is refused**, before anything changes, because n8n could not decrypt the credentials with it. Set the variable back to the installation's key (`docker compose exec n8n printenv N8N_ENCRYPTION_KEY` in `n8n_dir` shows it).
- **A missing fingerprint file on an existing installation is refused**, too, because the role cannot tell whether the variable is the installation's key. It does not write the file itself. The message gives the command that writes it from the key the running n8n uses; then run the role again.

## Normal and queue mode

With `n8n_workers: 0` (the default) n8n runs in its normal mode: the main instance runs every execution. With `n8n_workers: 1` or more the role runs **queue mode**: the main instance queues the executions of active workflows (production webhooks and triggers) in Valkey, and that many worker containers run them. The workers use the main instance's image, version and settings (`n8n_env` and the encryption key, database and queue). Executions that you start by hand in the editor stay on the main instance, unless `n8n_env` sets `OFFLOAD_MANUAL_EXECUTIONS_TO_WORKERS` to `true`.

```yaml
n8n_workers: 2
n8n_env:
  N8N_REINSTALL_MISSING_PACKAGES: "true"
```

- **Valkey keeps no data on disk** (`n8n_redis_image`, no snapshot, no append-only file, no volume, no password, reachable on the compose network only). The executions themselves live in PostgreSQL.
- **Each worker is a service of its own**, `worker-1` to `worker-<n8n_workers>`, so each has its own line in the health check. Lowering `n8n_workers` removes the extra workers.
- **The workers start after the main instance is healthy**, because the main instance migrates the database on start and a worker must not run against a schema that is not the new version's. The same order applies on an install and an update. A reconfigure and a rollback start the whole stack at once; no migration runs there.
- **Switching modes is a reconfigure** that moves no data, and workflows stay active. **Executions that run at that moment are lost** when you switch between normal and queue mode, because n8n's settings change and the main instance is recreated (raising or lowering a number of workers only adds or removes workers). Switch when nothing important runs.
- **Community nodes from the UI are not on the workers.** A worker has no n8n home of its own on disk; packages that you install from the UI land in the main instance's home. Set `N8N_REINSTALL_MISSING_PACKAGES` to `true` in `n8n_env` so that n8n installs the missing ones when a worker starts.

## Task runners

n8n runs the code of Code nodes in task runners. By default n8n starts them itself, inside its own container. The n8n image has no Python, so Python Code nodes cannot run there and every start logs `Failed to start Python task runner in internal mode`. In **external mode** the runners are containers of their own, made from the `n8nio/runners` image, which has both Node.js and Python:

```yaml
n8n_runners: true
n8n_runners_auth_token: "{{ vault_n8n_runners_auth_token }}"
```

- **One runner container per n8n process.** `runners` serves the main instance, `runners-worker-1` to `runners-worker-<n8n_workers>` serve the workers. Each runs JavaScript and Python. Changing `n8n_workers` adds or removes them with the workers.
- **The tag is always `n8n_version`**, because n8n and its runners must match. `n8n_runners_image` (default `docker.io/n8nio/runners`) names the image without a tag, for a mirror of yours. An update pulls both images before anything stops, and a rollback brings the runners back with n8n.
- **The token** is required, at least 32 characters (`openssl rand -hex 32` makes one). Keep it in a vault. The runners are on the compose network only, without Traefik and without a published port. n8n's side, the task broker on port 5679, listens on every network of the n8n container, the Traefik network included. Nothing routes to it, but containers on that network can reach it, and the token is what keeps them out.
- **`n8n_runners_env`** holds more settings for the runner containers only. The launcher in the image passes a fixed list of variables on to the runners, such as `N8N_RUNNERS_MAX_CONCURRENCY` and `N8N_RUNNERS_TASK_TIMEOUT`, and `GENERIC_TIMEZONE` to the JavaScript runner. A `GENERIC_TIMEZONE` in `n8n_env` does not reach the runners, so set it in `n8n_runners_env` too. Settings of n8n itself, its own `N8N_RUNNERS_*` tuning included, stay in `n8n_env`.
- **What Code nodes may import** is ruled by the launcher's configuration in the image, `/etc/n8n-task-runners.json`. It sets `NODE_FUNCTION_ALLOW_BUILTIN` (`crypto`), `NODE_FUNCTION_ALLOW_EXTERNAL` (`moment`) and the Python allowlists `N8N_RUNNERS_STDLIB_ALLOW` and `N8N_RUNNERS_EXTERNAL_ALLOW` (both empty), and it overrides these variables, whether they are in `n8n_env` or in `n8n_runners_env`. **JavaScript Code nodes that import other modules today stop working with the runners on.** To allow more, build your own image from `n8nio/runners` with another configuration file, push it under the tags of `n8n_version` and set `n8n_runners_image`.
- **Turning the runners on or off, a new token and new settings are a reconfigure**: no data moves and no backup is made. Turning them on or off and a new token recreate n8n and the workers as well, new settings in `n8n_runners_env` only the runners. Code nodes that run at that moment can fail, so pick a quiet time.

With the runners on, the role sets `N8N_RUNNERS_MODE`, `N8N_RUNNERS_AUTH_TOKEN` and `N8N_RUNNERS_BROKER_LISTEN_ADDRESS` for n8n and refuses them in `n8n_env`, together with `N8N_RUNNERS_BROKER_PORT`. In `n8n_runners_env` it refuses `N8N_RUNNERS_AUTH_TOKEN`, `N8N_RUNNERS_TASK_BROKER_URI` and `N8N_RUNNERS_LAUNCHER_HEALTH_CHECK_PORT`.

### Stops take time

When n8n stops, it waits for running executions to finish: `N8N_GRACEFUL_SHUTDOWN_TIMEOUT`, which the role sets to 30 seconds (n8n's own default, written out) unless `n8n_env` sets another value. The role gives the containers a `stop_grace_period` of 15 seconds more, so Docker never kills n8n while it is still waiting. A stop, a restart or a recreate can therefore take about 45 seconds, and an update in queue mode waits for two health phases (the main instance, then the workers), so it can take up to twice `n8n_health_timeout`, and with task runners one phase more. A run from a scheduler needs a timeout that allows for it.

## Users and sign-in

The owner is the account the role creates. Other users are invited from the editor, as in any n8n. The role configures no e-mail: set n8n's SMTP settings (`N8N_EMAIL_MODE`, `N8N_SMTP_HOST` and the rest) through `n8n_env`, for example for invitations to other users (the owner's password is locked in the UI), keeping their secrets in a vault.

## Data on a volume

`n8n_data_dir` holds three subdirectories, `postgres` (the database), `home` (n8n's home, `/home/node/.n8n`) and `files` (the directory `/files` for workflows that read and write files), and the `backups` of updates.

The Read/Write Files from Disk nodes may use only `/files` and its subdirectories: the role sets `N8N_RESTRICT_FILE_ACCESS_TO` to `/files` on the main instance and every worker, which all see the same directory. n8n's own default, `~/.n8n-files`, is inside the container and would be lost on every recreate (a reconfigure, an update, a rollback). To allow more directories, set `N8N_RESTRICT_FILE_ACCESS_TO` in `n8n_env` to a list separated by `;`, and keep each of them on storage that outlives the container; the role binds only `/files`. It can be the mountpoint of a block volume that you mount with `base_mounts` of the [`base`](/infra-collection/guide/base/) role:

```yaml
base_mounts:
  - src: /dev/disk/by-id/scsi-0HC_Volume_12345678
    path: /srv/n8n
n8n_data_dir: /srv/n8n
n8n_data_dir_mountpoint: true
```

Only an install creates the subdirectories, and the containers bind them without creating a missing one. A volume that is not mounted after a reboot (`nofail`) therefore keeps the containers from starting; Docker does not make an empty database. A run that finds the compose file but not `postgres`, `home` and `files` fails in every state, before any other refusal (the marker of a failed update among them), creates nothing and tells you to mount the volume and run again.

- With `n8n_data_dir_mountpoint: true`, every run first fails unless `n8n_data_dir` is a mountpoint, so an install never writes onto an empty mountpoint directory of the root disk.

**Backups of the server do not cover volumes.** Hetzner's server backups and snapshots, for example, do not include volumes. The role's backups lie in `backups/` on the same volume as the data, so they protect against a failed update, not against losing the volume. Back the data up separately, and the encryption key with it.

### A failed install

While an install runs, the role keeps a marker `install-incomplete` in `n8n_dir`. It is removed when n8n is healthy. After a failure the marker stays and every later run refuses and changes nothing, because the database may be half filled. A failed install stops the stack and deletes nothing. The failure message says what to remove to start over:

- First check that nothing in the installation is worth keeping.
- Run `docker compose down` in `n8n_dir` (only if the compose file exists).
- Remove the compose file `compose.yaml`, the fingerprint `encryption-key.sha256` and the marker `install-incomplete` in `n8n_dir`, and the subdirectories `postgres`, `home` and `files` of `n8n_data_dir`. Only these.
- Run the role again.

## Updates

Raise `n8n_version` and run the role. n8n migrates its database schema on start, so the role takes a backup before the new version starts. For an update it:

1. Pulls the new image, and with `n8n_runners` the task runners' image of the same version. A failed pull changes nothing.
2. Stops n8n and its workers, then the task runners, so nothing writes during the backup. Valkey and the database keep running.
3. Makes the backup `backups/<UTC time>-<installed version>/` in `n8n_data_dir` (mode `0700`): `n8n.dump` (`pg_dump -Fc`, read back in full to check it), `home/` (a full copy of the n8n home, which holds the community nodes and settings; not hard links, because n8n rewrites files in it) and the compose file it ran with. The files directory is not part of it. The backup is made below a `.partial` name and renamed when complete.
4. Writes the new files, starts the stack and waits up to `n8n_health_timeout` seconds for everything to be healthy. In queue mode the workers follow the main instance, and the task runners follow them, see [Normal and queue mode](#normal-and-queue-mode).
5. Checks that the new image can make the owner's password hash, see [The owner](#the-owner).
6. Removes the oldest backups so that the newest `n8n_dumps_keep` remain.

n8n needs no database check of its own: its readiness check (`/healthz/readiness`) already fails while a migration is not applied or the database does not answer. So an update that leaves n8n unable to use its database is rolled back, and a run without changes fails while it stays so.

A failure before the backup is complete removes the partial backup, starts the installed version again and fails; nothing else changed: the role removes `update-in-progress` again and writes no `update-failed`.

**Leftover `.partial` and `-failed` directories in `backups/` are never pruned.** Only complete backups, named by time and version, are. A `.partial` directory is left when a run was killed in the middle of a backup. With the marker of that update (step `backup`, see [An update that did not finish](#an-update-that-did-not-finish)), the next run that gets past its checks removes it; one without the marker, left by a version of the collection before `update-in-progress`, stays: look at it and remove it by hand (`rm -rf`). `<backup>-failed` is described below.

### Rollback

When the update fails after the backup, the role:

1. Stops the whole stack (n8n, workers, Valkey and the database), then every other container of the project that still runs (one of a service the compose file on disk does not name, such as a worker of another `n8n_workers`), so that nothing writes to the database while it is restored, and puts the previous compose file back.
2. Starts the previous database, drops and recreates the database empty and loads the dump (not `--clean`, so tables the new version added do not survive).
3. Moves what the failed attempt left in `home` to `backups/<backup>-failed/home/` and puts the backup's `home` in its place, entry by entry: `home` itself never goes missing, so a rollback or restore stopped there can simply be run again. A move that fails stops it before the backup's copy is put in place, so nothing of the failed attempt is lost; the rollback then fails as described below.
4. Starts the previous stack and waits up to `n8n_rollback_timeout` seconds for it to be healthy. The default is `n8n_health_timeout`; raise it when the previous version boots slowly.

The run then fails with "update to X failed, rolled back to Y". If the rollback fails too, the message names the backup and the steps to restore by hand.

**`<backup>-failed` directories are never pruned.** They hold the home of the failed attempt. Look at them, then remove them by hand once you do not need them.

### The marker of a failed update

A failed update writes `update-failed` in `n8n_dir`. It is YAML with `failed_version`, `rolled_back_to` (empty when the rollback failed), `backup`, `time` and, when the rollback failed, `restore_error`. While the marker names the pinned version, every run fails before it changes anything, so a nightly run does not try the same broken update again. To go on:

- Pin another version. The first successful run with it removes the marker.
- Or remove the marker (`rm <n8n_dir>/update-failed`) to try the same version again, once the cause is fixed.

**A marker whose rollback failed too blocks every version.** With an empty `rolled_back_to`, the database may be empty or half restored, and any version would take a fresh backup of that state and remove the marker, the last pointer to the real backup. The role therefore refuses every `n8n_version`, an older one too (this refusal comes before the downgrade refusal), and changes nothing. Its message names the backup and the steps. Restore by hand from the named backup: stop the stack, put the backup's `compose.yaml` back, recreate the database and load `n8n.dump` with `pg_restore`, put the backup's `home` back in place of `n8n_data_dir/home` and start the stack with `docker compose up -d`. Then remove the marker. (A missing data directory comes first: mount the volume, then see the marker.)

### An update that did not finish

From its first change until it is healthy or rolled back, an update keeps a marker `update-in-progress` in `n8n_dir`. It is YAML (root, mode `0600`) with `from_version`, `to_version`, `step` (`backup` or `update`), `backup` (once the step is `update`) and `time`. It comes with a copy of the compose file from before the update (`update-in-progress.compose.yaml`). The copies hold secrets, so they are readable by root only; all of these files are removed when the update is healthy or rolled back, the marker first: a run stopped in between leaves only the copy, which the next run removes.

A run that was killed or lost its connection leaves the marker behind, and the next run does not take the half-done update for a finished one:

- **The step is `backup`.** Nothing but the backup was touched. The next run removes the partial backup and the marker, then goes on as any run does: it updates only while `n8n_version` is still newer than the installed version.
- **The step is `update`.** Every later run refuses and changes nothing. Its message names both versions and the backup. n8n may be stopped, running the new version or half migrated, so look at it first, then choose:
  - Restore: set `n8n_restore_interrupted: true` for one run. The role restores the backup and puts back the files from before the update: the compose file, then the database and the n8n home from the backup, the workers among the services. The run ends there and does not try the update again; the next run, without the variable, does.
  - Or keep n8n as it is: check that it works, remove the marker (`rm <n8n_dir>/update-in-progress`) and run the role again.

If the restored stack is not healthy, the role writes `update-failed` as a failed rollback does and fails, see [The marker of a failed update](#the-marker-of-a-failed-update). A restore that finds a `<backup>-failed` directory of an earlier rollback of the same backup keeps it and moves what it finds now to `<backup>-failed-<UTC time>`. The home of the failed attempt is in `<backup>-failed`. A healthy restore is a successful run, so it also removes an `update-failed` of another version, as the first successful run does.

`n8n_restore_interrupted` is for one run: remove it after the run. It is refused when there is no interrupted update, and so is a marker that is not YAML, lacks its keys or cannot be read, and a restore whose copies or dump are missing; the message names the file. If `update-failed` stands beside `update-in-progress` and both name the same backup (a rollback that stopped after it wrote the first), the role removes `update-in-progress` and its copies, and `update-failed` decides. A run that another check refuses (another PostgreSQL major, say) leaves both files as they are; the first run that gets past its checks removes `update-in-progress`. With `n8n_restore_interrupted` set, a refusal of an `update-failed` says that the variable does not apply while that file stands, and what to do: beside the marker of the same backup there is nothing left to restore, so remove the variable; beside a marker of another backup, deal with `update-failed` first, then run the role again with the variable. An `update-failed` of another backup is left from an earlier update that was rolled back; the role then handles `update-in-progress` as described above, so a marker with step `update` is still refused, or restored with `n8n_restore_interrupted`.

### Changing the database password

PostgreSQL takes the password from the compose file only when it creates the database. A new `n8n_db_password` alone would reach n8n but not the database, and n8n could not connect. So when `n8n_db_password` differs from the password in the compose file, the role asks the database whether it takes the new one, and if it does not, refuses before it changes anything. To change the password:

1. Set it in the database first: in `n8n_dir`, run `docker compose exec db psql -U n8n -d postgres` and enter `\password n8n` (an `ALTER USER n8n PASSWORD` that keeps the password off the command line and out of the shell history).
2. Put the same password into `n8n_db_password` and run the role. The run is a reconfigure that recreates the containers with the new password.

## Proxy and TLS

n8n joins the external Docker network `n8n_traefik_network` (`proxy`) and carries the Traefik labels of **two routers** on `n8n_hostname`:

| Router | Paths | Middlewares | Priority |
|---|---|---|---|
| `<project>` (the UI) | the editor, the UI's REST API (`/rest/`) and everything else | `n8n_traefik_middlewares` | `n8n_traefik_priority` (`100`) |
| `<project>-public` | `/webhook/`, `/webhook-test/`, `/webhook-waiting/`, `/form/`, `/form-test/`, `/form-waiting/`, `/mcp/`, `/mcp-test/` and, with `n8n_traefik_public_api`, `/api/v1/` | `n8n_traefik_webhook_middlewares` | `n8n_traefik_priority` + 1 |

`n8n_traefik_entrypoints` selects the entrypoints of both (empty uses Traefik's default ones). The priority keeps both above catch-all routers such as the error-page routes of the `traefik` role. Traefik terminates TLS; plain HTTP stays on the compose networks.

**Why two routers.** The editor is for people and belongs behind an allowlist or a login proxy; webhooks, forms and MCP triggers are called from outside by services and browsers that cannot pass either. Put the restrictive middlewares (an IP allowlist, for example) on `n8n_traefik_middlewares` and leave the webhook ones empty, or give the public router its own:

```yaml
n8n_traefik_middlewares: [office-only@file]
n8n_traefik_webhook_middlewares: [rate-limit@file]
```

The `-test` and `-waiting` paths are in the public router because a workflow under test, a form and a waiting execution are called from outside as well. n8n's own **public API** (`/api/v1/`, used with API keys) stays on the UI router by default, behind the same middlewares as the editor. Set `n8n_traefik_public_api: true` to move it to the public router, when scripts outside the allowlist need it; the keys are then its only protection.

## Gotchas

- **Back up the encryption key.** The dump and the home copy are useless for credentials without it. A changed key and a missing fingerprint file are refused.
- **The owner is the variables'.** Change the owner's password through `n8n_owner_password`, not in the UI, where it is locked.
- **Pin the exact release.** The major must be 2, from 2.17.0; an update goes through the dump and the rollback above.
- **No downgrades and no PostgreSQL major change.** Both are refused before any change, and so is a PostgreSQL image older than 18.
- **Backups are not offsite backups.** The role backs up before updates only, on the data volume. Scheduled and offsite backups are yours to set up.
- **A new database password goes into the database first.** See [Changing the database password](#changing-the-database-password).
- **The task runners have their own import rules.** See [Task runners](#task-runners) before you turn them on.
- **Switching between normal and queue mode loses running executions.** And community nodes from the UI are not on the workers without `N8N_REINSTALL_MISSING_PACKAGES`.
- **Stops are slow on purpose.** About 45 seconds with the defaults, see [Stops take time](#stops-take-time).
- **A failed rollback blocks every version** until the backup is restored by hand and the marker removed.
