---
title: Troubleshooting
description: What each ddev-sync error means and how to fix it, grouped by the part of a sync that failed.
sidebar:
  order: 3
---

Most errors ddev-sync prints end with a `More:` link to its entry on this page. Entries below show the message abbreviated, in its own words, then why it happens and the fix. Messages that have no entry of their own link to the section of the area they belong to.

Add `-v` to see each step's plan and `-vv` to see command output. See [Command line](/ddev-sync/reference/cli/).

## Command line

Options are checked before anything runs. These usage errors (an unknown or misplaced option, a refused combination of options, an unknown step name) print without a `More:` link.

- **`No such option: --target`** with a hint that it must precede the subcommand: you wrote the option after the subcommand. Move it before: `ddev sync --target=production doctor`.
- **`--features and --no-features cannot be used together`**, **`--features named no features`**: use one of the two. An empty `--features=` is often an unset shell variable.
- **`--steps … cannot be combined with 'build'`** and **`… cannot be combined with 'init'`**: `build` and `init` choose their own steps, so drop the option.
- **`--steps names no step`**, **`not available for this project: …`**, **`unknown step '…'`**: pass names from `db`, `files`, `s3`, `sanitize`, `setup`. The message lists those the project has work for; `s3` needs an `s3` block.
- **`no steps selected. Without a terminal there is nothing to ask`**: there is no terminal, so pass `--steps` or `--yes`.
- **`no target selected`**: several targets are defined and there is no terminal; pass `--target`. `ddev sync targets` lists them.
- **`cannot confirm …: no input is available`**: a confirmation was needed with no input; pass `--yes`.
- **`Interrupted during <step>…`**: you pressed Ctrl-C. The message says whether the local database is partly replaced or not sanitized and which command to re-run. Exit code 130; the `post_sync` hooks did not run.

## Configuration

Your files are checked when a sync starts, so most of these appear before any step runs.

- **`<file>: missing the required key 'version: 1'`**, **`config version N is not supported`**: start the file with `version: 1`.
- **`could not be parsed as YAML`**, including **`found the key 'x' more than once`**: fix the syntax or remove the duplicate key.
- **`both .ddev/ddev-sync/local.yaml and .ddev/ddev-sync.local.yaml exist`**: only one can be the local layer. Move the contents into `.ddev/ddev-sync/local.yaml` and delete the other.
- **`<path>: unknown list mode 'x'`**, **`a list directive accepts only 'mode' and …`**, **`has 'mode' but no 'commands'`**: a list directive takes `mode` (`extend`, `prepend`, `replace`) and its list, nothing else. See [Merging lists](/ddev-sync/reference/configuration/#merging-lists).
- **`.ddev/config.yaml not found - this does not look like a DDEV project`**: run `ddev sync` from the project, or check `--project-root`.
- **`database.remote_credentials: wp_cli cannot be used with provider: docker`**: the endpoint has no PHP. Use `env` or `explicit`.
- **`env.default cannot be used with strategy 'append_block'`**, **`env.file must be a file name or a list`**, **`files.paths entry … is missing 'remote'`**: fix the key as the message says. See [Configuration](/ddev-sync/reference/configuration/).

## Targets

### Unknown target

**What you see:** `unknown target 'x'; defined targets: a, b`

**Why:** the name in `--target` is not defined in any of the three layers, or a target it `extends` is not.

**Fix:** use a name from the list, or run `ddev sync targets` to see every target and the file that defines it.

### No targets defined

**What you see:** `no sync targets are defined; run 'ddev sync init' to create one`

**Why:** none of the global, project and local files has a `targets:` entry. Targets cannot come from a profile.

**Fix:** run `ddev sync init`, or add a target by hand. See [Targets](/ddev-sync/guide/targets/).

Other target messages name the target and the key:

- **`a target name must be text`**: YAML read an unquoted `yes`, `no`, `on`, `off`, number or date as something else. Quote the name.
- **`Extra inputs are not permitted`**, or an invalid `stage`, `layout` or `provider`: a misspelled key or value. The valid ones are in [Configuration](/ddev-sync/reference/configuration/#targets).
- **`missing host, path, stage`** or **`missing user, port`**: the resolved target lacks them. Set them, or inherit them with `extends`. `ssh_alias` does not help inside DDEV; write out host, user and port.
- **`circular extends chain`**, **`extends … which is not defined anywhere`**, **`extends chain deeper than 16`**: fix the `extends` chain.
- **`uses provider: docker and also sets jump_host`**, **`… with layout: deployer`**, **`sets sync_port without provider: docker`**: remove the combination the message names.

## Connection

### Host key changed

**What you see:** ssh's `REMOTE HOST IDENTIFICATION HAS CHANGED`, or, for a Docker endpoint, `the sync endpoint's host key is not the one recorded for it`.

**Why:** the host's key differs from the one remembered in `known_hosts`. The host was reinstalled or its key rotated, or something else answers in its place. For a Docker endpoint the usual cause is a redeploy that dropped the volume holding its host key. ddev-sync never accepts a changed key.

**Fix:** decide whether the change is expected. If it is, remove the host's line from `.ddev/ddev-sync/home/.ssh/known_hosts`. For a Docker endpoint, also check that the volume mounted at `/etc/ssh/keys` survived the redeploy.

### Cannot reach the host over SSH

**What you see:** `cannot reach <host> over ssh. Run 'ddev auth ssh' and try again, or check the target's host, user and port.` followed by ssh's own message, such as `Permission denied (publickey)` or a timeout.

**Why:** the key is not in DDEV's agent, the host, user or port is wrong, or the host is not reachable within the 10 second connect timeout. Passwords and passphrases are never asked for, so a key that needs one fails here.

**Fix:** run `ddev auth ssh`, restart, and check `ddev sync doctor`. Compare the target's `host`, `user` and `port` with a plain `ssh` from your own shell.

### Connection closed by the remote host

**What you see:** `<host> closed the connection. Typical causes are the server's limits on logins: sshd's MaxStartups or PerSourcePenalties, or fail2ban banning this address; waiting usually helps.` followed by ssh's `closed by remote host` or `Connection reset`. Under `provider: docker` the message adds that a reset can also mean the endpoint container is not running.

**Why:** a server that accepts the connection and then drops it is most often limiting recent logins: sshd's `MaxStartups` (too many unauthenticated connections at once), OpenSSH's `PerSourcePenalties` (a temporary block after failed or abandoned logins), or fail2ban banning the address. ddev-sync already reuses one connection per run, so a single sync does not trigger it; repeated `doctor` runs, failed attempts and other tools can. Under `provider: docker` a reset can also come from Docker's port forward when no endpoint is listening behind it.

**Fix:** wait a few minutes and try again. If you keep hitting it, ask the host's operator to exempt your address. Under `provider: docker`, run `docker logs` on the endpoint container on the Docker host: an endpoint that refused to start explains its reason there (see [Endpoint UID or GID](#endpoint-uid-or-gid) and [No authorized keys](#no-authorized-keys)).

### Jump host refuses to forward

**What you see:** `the host in between refused to forward the connection. A jump host needs 'AllowTcpForwarding yes' in its sshd_config`

**Why:** the bastion's SSH server forbids forwarding, as many hardened images do.

**Fix:** set `AllowTcpForwarding yes` on the jump host, or connect without it.

### Shared connection directory

**What you see:** `/tmp/ddev-sync-<uid> holds this user's shared ssh connections, but it is not a directory that only this user can enter. Remove it, and run the command again.`

**Why:** the shared connection socket is a way into the remote shell, so ddev-sync only uses a directory that only you can enter. Something else created that path, or its permissions were loosened.

**Fix:** remove `/tmp/ddev-sync-<uid>` inside the sync container, or restart the project, then run again.

## Preflight

The preflight step runs before everything else, and `ddev sync doctor` shows the same checks as rows.

### Remote path is not readable

**What you see:** `the path '<path>' exists on the far side but cannot be read.`

**Why:** the SSH user cannot read the project directory. Under `provider: docker` this is usually a uid mismatch.

**Fix:** fix the permissions, or for a Docker endpoint set `DDEV_SYNC_UID` and `DDEV_SYNC_GID` to the ids that own the mounted volumes.

### Deploy path does not exist

**What you see:** `the deploy path '<path>' does not exist on <host>; check the target's 'path' setting`

**Why:** `path` is wrong, or with `layout: deployer` no release has been deployed yet.

**Fix:** correct `path`. With a `deployer` layout it is the directory that holds `current/` and `shared/`.

### Not enough free space

**What you see:** `only N MB free on the project volume; a sync wants at least 2 GB`

**Why:** the dump and the files need room locally.

**Fix:** free disk space, or delete leftovers in `.ddev/.downloads/`.

### Required table is missing

**What you see:** `sanitize rule 'r' requires table 't', which does not exist on <host>'s database` or `… has it as 'T' - only the letter case differs`. It adds `Nothing was downloaded or imported.`

**Why:** a rule with `requires_table` names a table the remote does not have, which would make that rule do nothing. The check runs before the dump. On WordPress it is usually a different table prefix.

**Fix:** name the right table in your configuration; for WordPress set `database.wp_table_prefix`. If the table is genuinely optional, add `tolerate_missing_table: true` to the rule.

### Column named by a fake rule is missing

**What you see:** `sanitize rule 'r' names column 'c' on table 't', which does not exist on the remote database. Nothing was downloaded or imported.`

**Why:** a `fake` rule lists a column or key column the remote table lacks.

**Fix:** correct the column name in the rule. To drop a profile rule, replace the whole `sanitize.rules` list with `mode: replace`.

### No SSH agent

**What you see:** the `ssh agent` row of `doctor`: `SSH_AUTH_SOCK is not set - run 'ddev auth ssh' and restart the project`, that the socket does not exist or is not readable and writable, or that it `does not answer`.

**Why:** DDEV's SSH agent has no keys, or the sync container cannot use its socket. A socket that does not answer is one a restarted agent left behind: DDEV v1.25.5 serves `socket` and leaves the older `proxy-socket` in place. The sync moves to the one that answers by itself, so this only shows when neither does.

**Fix:** run `ddev auth ssh` and `ddev restart`. To see which keys the sync can use, run `ddev exec -s sync ssh-add -l`.

### Too many authentication failures

**What you see:** the `ssh connection` row of `doctor`, or a step, ends with `Too many authentication failures` or `Permission denied (publickey)`, although the right key is in your agent.

**Why:** SSH offers the agent's keys one after another, and the server stops after a few. Every refused key also counts as a failed login, which fail2ban may ban you for.

**Fix:** set [`ssh_public_key`](/ddev-sync/reference/configuration/#targets) on the target to the key that belongs there, or keep fewer keys in the agent.

### Web container not reachable

**What you see:** the `web container` row of `doctor`: `/var/run/docker.sock is not mounted`, `is mounted but not usable by this user`, or `ddev-<project>-web did not answer`.

**Why:** setup commands, WP-CLI and Deployer run in the web container through the Docker socket. The sync container cannot reach it, or the project is stopped.

**Fix:** `ddev restart`, which rediscovers the socket's group. If it persists, reinstall the add-on.

Other preflight messages:

- **`unexpected output from the remote probe`**: a login banner or restricted shell is printing text. Quiet it for non-interactive sessions.
- **`the database credentials did not authenticate`**: the credentials found or entered are wrong. See [Database credentials missing](#database-credentials-missing).
- **`could not list tables on the remote database`**: the check before the dump could not run. Read the database message after it.

## Database

### TLS certificate verification fails

**What you see:** one of these, wherever the remote database is queried (the dump, the preflight table and column checks, and the credentials check), followed by `If the server's certificate is self-signed, set 'database.verify_server_cert: false' in .ddev/ddev-sync.yaml`:

- `the remote dump failed (exit N): … certificate …`
- `could not list tables on the remote database to verify sanitize rules before the dump: … certificate …`
- `could not list columns on the remote database to verify sanitize rules before the dump: … certificate …`
- `the database credentials did not authenticate on <host>: … certificate …`

**Why:** the database client on the remote verifies the server's TLS certificate and a self-signed one fails. This shows with a MariaDB client 11.4 or newer against a MySQL server, which includes the Docker endpoint.

**Fix:** set `database.verify_server_cert: false` for a server you trust. It affects only the remote `mysql` and `mysqldump`.

### No environment file on the remote

**What you see:** `no environment file found on <host>; looked at: <paths>`

**Why:** with `remote_credentials: env`, none of the candidate files exist on the remote.

**Fix:** name the file in `database.env_file`, run `ddev sync init` and pick it, or use `explicit` credentials.

Under `provider: docker`, a stack with no `.env` to mount can hand its credentials to the endpoint as environment variables instead: list them in `DDEV_SYNC_EXPORT_ENV` on the endpoint. See [Credentials from the stack's environment](/ddev-sync/guide/docker-endpoint/#credentials-from-the-stacks-environment).

### Variable missing in the remote env file

**What you see:** `<VAR> is not set in <path> on <host>`

**Why:** the file lacks a variable that `database.env_map` maps to name, user, password, host or port, or it is empty. Under `provider: docker` this also covers the endpoint's handover: a variable listed in `DDEV_SYNC_EXPORT_ENV` but set to nothing is handed over empty and lands here.

**Fix:** map the variable the file actually uses in `database.env_map`, or use `explicit` credentials. For the handover, give the variable a value on the endpoint, or list the name your stack really uses.

### Database credentials missing

**What you see:** `database.credentials is missing name, user, …`

**Why:** `explicit` needs all five of `name`, `user`, `password`, `host`, `port`.

**Fix:** add them to `.ddev/ddev-sync/local.yaml`. They are secrets and do not belong in the committed file.

### wp-cli cannot read wp-config

**What you see:** `could not read wp-config on <host> via wp-cli in <dir>: …`

**Why:** WP-CLI is missing on the remote or finds no `wp-config.php`. This is the normal result on an environment-file based setup such as Bedrock.

**Fix:** set `database.remote_credentials: explicit` with `database.credentials`, and `database.wp_table_prefix`.

### Dump is incomplete

**What you see:** `the dump is incomplete (N bytes, no completion marker) - the connection probably dropped. Nothing was imported; run the sync again.`

**Why:** the dump ended without the marker `mysqldump` writes last, so the connection broke or the remote command was cut off. The import checks the same thing and reports `<dump> is incomplete; delete it and run the sync again` when a leftover or partial `dump.sql` is found.

**Fix:** delete `.ddev/.downloads/dump.sql` if the import reports it, then run the sync again. If it repeats, check the remote's connection limits, see [Connection closed by the remote host](#connection-closed-by-the-remote-host).

Other database messages:

- **`unknown credential source 'x'`**: `remote_credentials` must be `env`, `explicit` or `wp_cli`.
- **`the remote dump failed (exit N)`** without a certificate hint: the database message follows, such as an access denied.
- **`database.verify_server_cert must be true or false`**.
- **`dump.sql is not in …`**: the import ran without a dump. Include `db` as a whole in `--steps`.
- **`could not rewrite … to remove DEFINER clauses`**: usually a full disk. The local database is empty at that point; run again after freeing space.
- **`import cancelled by the user`**: you answered no to dropping the local database.
- **`could not create the local database`** and **`importing dump.sql failed`**: the local database container is not running, or the project uses a database ddev-sync does not support. See [Installation](/ddev-sync/getting-started/installation/#database-support).

## Files

- **`the files step pulls <path>, which the remote does not have`**: the preflight found a `files.paths` entry with nothing behind it, for example a Laravel project that stores its uploads in S3 and has no `storage/app/public/`. Nothing has been changed. Leave the files step out with `--steps` or in the picker, correct `files.paths`, or mark the entry `optional: true` if the remote may lack it.
- **`skipping <path>: optional, and the remote does not have it`**: not an error. The entry is marked `optional`, so the sync continues without it. The TYPO3 profile marks `public/uploads/` this way.
- **`rsync of <path> failed (exit N)`**: the rsync message follows. Typical causes are a missing remote directory, no permission, or no rsync on the remote.
- **`path 'x' resolves to …, which is outside the project root`**: a `local` or `workdir` leaves the project. Use a path inside it.
- **`s3_sync needs a 'remote' block`**, **`the 'remote' S3 block is missing endpoint`**: complete both S3 blocks.
- **`s3.<side>.<key> is set in .ddev/ddev-sync.yaml, which is committed`**: move S3 keys to `.ddev/ddev-sync/local.yaml` or the global file.
- **`rclone … failed`**: the rclone message follows, with secrets masked.

## Env

### No environment file in the project

**What you see:** `no environment file found in the project; looked at: <paths>`

**Why:** the env step rewrites the local environment file after the import, and none of the candidates exists. It is raised after the database is imported.

**Fix:** create the file, or name it in `env.file`. For a project that needs no rewrite, set `env.strategy: none`. `ddev sync init` asks about this beforehand.

### Env-pull variable missing

**What you see:** `env.pull cannot be honoured. Nothing has been changed.` and a line `not set in <path> on <host>: <NAMES>.`, followed by a hint that depends on the provider.

**Why:** a name in `env.pull` is not in the file the sync reads on the remote. That is the first file that exists among `database.env_file`, else `env.file`, else `.env.local` and `.env`, relative to the target's data root (see [database](/ddev-sync/reference/configuration/#database)), and the files are not merged. A name that is set but empty is fine and is written empty. The check runs before the database is touched.

**Fix:** under `provider: server`, set the variable in that file, or take it out of `env.pull`. Under `provider: docker`, when the file is the endpoint's handover, add the names to `DDEV_SYNC_EXPORT_ENV` on the endpoint, or set it to `all`, see [Handing over everything with `all`](/ddev-sync/guide/docker-endpoint/#handing-over-everything-with-all). When the file is a mounted `.env`, the message says the mounted file wins over what the endpoint hands over: remove the mount, or put the names in it.

### Env-pull value has a line break

**What you see:** `env.pull cannot be honoured. Nothing has been changed.` and a line `the value has a line break in <path> on <host>: <NAMES>. A pulled value has to fit on one line, so set them locally by hand and take them out of env.pull.`

**Why:** a pulled value spans lines on the remote, which the local file cannot take over. In a mounted `.env` that is a quoted value whose closing quote is on a later line. In the endpoint's handover the name is in the `DDEV_SYNC_SKIPPED` line, because the endpoint, set to `all`, leaves a value with a line break out.

**Fix:** take the name out of `env.pull` and set it in the local file yourself.

### Env-pull no example file

**What you see:** `env.pull cannot be honoured. Nothing has been changed.` and a line `no environment file in the project to write them to; looked at: <paths>, and there is no .env.example to create one from.`

**Why:** `env.pull` creates the first `env.file` candidate from `.env.example` when none of them exists, and there is neither. It is checked before the database is touched.

**Fix:** create one of the candidate files, or add an `.env.example` to the project root, then run the sync again.

Other env messages:

- **`unknown env strategy 'x'`**: use `patch_keys`, `append_block` or `none`.
- **`env rewrite cancelled by the user`**: you declined the diff.
- **`env.pull needs env.strategy: patch_keys, but the strategy is 'x'`**: `append_block` and `none` cannot replace a whole value. Set `env.strategy: patch_keys`. This is also checked by `--dry-run`.
- **`env.pull cannot name X`**: the name starts with `DDEV_SYNC_`, or says where the database is (the `database.env_map` names, `DB_URL`, `DATABASE_URL`). Take it out.
- **`env.pull needs its env.file candidates in the project root, got x`**: an `env.file` candidate holds a slash. Name files in the project root.
- **`env.set keeps its own value for X, so env.pull does not bring them`**: a notice, not an error. A name in both `set` and `pull` keeps the `set` value.
- **`copied as written, refers to another variable and resolves against the local file: X`**: a notice. The value was copied from a remote `.env` and holds a `$` that the local loader resolves, so it reads differently unless the other variable is local too.

## Sanitize

### Malformed sanitize switch

**What you see:** `sanitize.disable_sanitize must be true or false, got 'yes'`

**Why:** the three `disable_*` switches accept only literal `true` or `false`. This is also checked by `--dry-run`.

**Fix:** write `true` or `false` unquoted.

### Unknown fake kind or setting

**What you see:** `sanitize rule 'r': column 'c' has unknown kind 'k' (known: city, email, …)`, or `unknown setting 's' for kind 'k'`, `kind 'integer' needs both 'min' and 'max'`, `'version' must be 4 or 6`.

**Why:** a `fake` rule uses a kind or setting that does not exist. These are checked before the dump.

**Fix:** use a listed kind and its settings, see [Sanitizing](/ddev-sync/guide/sanitizing/).

### Sanitize rule failed

**What you see:** `sanitize rule 'x' failed: <database message>`

**Why:** the rule's SQL failed locally: a table or column missing, or a typo. Rules stop at the first failure, after the import.

**Fix:** correct the SQL, or add `tolerate_missing_table: true` if only a missing table is acceptable.

### Production URL not set

**What you see:** `could not resolve ${PRODUCTION_URL}: 'sanitize.production_url' is not set.`

**Why:** a rule uses `${PRODUCTION_URL}`, as WordPress's URL rewrite does. This is checked before the database is touched.

**Fix:** set `sanitize.production_url` to an `http://` or `https://` address, or run `ddev sync init`, which asks for it.

Other sanitize messages:

- **`a sanitize rule is missing 'name'`**, **`has neither 'sql' nor 'operation'`**, **`has both`**, **`sets 'requires_table' but has no 'sql'`**, **`'personal_data' must be true or false`**: fix the rule's shape, see [Configuration](/ddev-sync/reference/configuration/#sanitize).
- **`uses unknown operation 'y'`**: use one of `clear_mail_config`, `create_admin`, `fake`, `flush_cache`, `reset_passwords`, `search_replace`.
- **`not a safe SQL identifier`**: `database.wp_table_prefix` or `database.symfony_user_table` holds characters other than letters, digits and underscores.
- **`creating the admin user failed`**: the driver does not exist in this site; for TYPO3 try `driver: console`. The database is already imported and the earlier rules have run.
- **`could not resolve ${WP_TABLE_PREFIX}`**: set `database.wp_table_prefix` when credentials do not come from `wp_cli`.

## Setup

- **`command failed (exit N): <command>`**: the command in `setup.commands` or a hook failed in the web container. Add `allow_failure: true` if that is tolerable. Exit 127 means the program is not in the web container.
- **`a command entry needs either 'run' or 'operation'`**, **`'workdir' must not be empty`**, **`unknown operation`**: fix the entry, see [Configuration](/ddev-sync/reference/configuration/#setup-and-hooks).
- **`post_sync hook failed`**: only a notice; the sync's own result stands.

## Deployer

### Deployer not found

**What you see:** `could not find Deployer in the web container: neither vendor/bin/dep nor a 'dep' on its PATH ran`

**Why:** the target has a `deployer:` block and the web container has no Deployer.

**Fix:** `ddev composer require --dev deployer/deployer`, or enter the connection by hand.

### Several Deployer hosts

**What you see:** `Deployer declares several hosts (a, b); name the one to use with 'deployer: {host: <alias>}'`

**Why:** `deploy.php` declares more than one host and none was chosen.

**Fix:** set `deployer.host` to one of the listed aliases.

Other Deployer messages:

- **`dep config --format=json failed`**: `deploy.php` has an error, or the web container is stopped. Run `ddev start` and try `ddev exec vendor/bin/dep config`.
- **`Deployer reports no hosts`**, **`has no host 'x'`**, **`has no 'deploy_path'`**: declare the host in `deploy.php`.
- **`… cannot be set on a target that extends one with a 'deployer:' block`**, **`a 'deployer:' block owns the connection`**: remove `host`, `user`, `port`, `path`, `layout` beside the block. See [Deployer](/ddev-sync/guide/deployer/).

## Docker endpoint

### Sync port missing

**What you see:** `uses provider: docker but sets no sync_port`

**Why:** the endpoint is reached through the Docker host on the port the stack publishes.

**Fix:** set `sync_port` to that port. See [Docker endpoint](/ddev-sync/guide/docker-endpoint/).

### Endpoint UID or GID

**What you see:** in the endpoint container's log, `ddev-sync-endpoint: DDEV_SYNC_UID=x: the endpoint runs its sessions as this uid and will not run them as root or under a name.` The container exits.

**Why:** an unset or empty `DDEV_SYNC_UID` or `DDEV_SYNC_GID` defaults to `33` and never triggers this error. It appears when a value is set but is not a positive number: a name, a float, or `0`. The same entry covers `could not give sync uid N and gid N`, when the account could not be changed to those ids.

**Fix:** set both to the numeric ids that own the application files the stack mounts, or leave them unset to get `33`. Read the message with `docker logs`.

### No authorized keys

**What you see:** in the endpoint container's log, `ddev-sync-endpoint: no authorized keys.` or `the authorized keys are not readable as public keys.` The container exits.

**Why:** no key was supplied, or a line is truncated or has Windows line endings.

**Fix:** set `DDEV_SYNC_AUTHORIZED_KEYS`, mount a key file at `/etc/ddev-sync/authorized_keys`, or both, and check the lines.

### Endpoint export env name invalid

**What you see:** in the endpoint container's log, `ddev-sync-endpoint: DDEV_SYNC_EXPORT_ENV lists <name>, which is not a variable name the endpoint can hand over.` The container exits. When the list holds an `=` anywhere, as in `NAME=value` or `NAME = value`, the message is `DDEV_SYNC_EXPORT_ENV holds an =.` instead and quotes nothing from the list, so the value stays out of the log.

**Why:** `DDEV_SYNC_EXPORT_ENV` lists a name that is not a plain variable name: it has a character other than a letter, digit or underscore, it starts with a digit, or it is one of the endpoint's own `DDEV_SYNC_` settings, which include the authorized keys and are never handed over.

**Fix:** list variable names only, separated by commas or spaces. See [Credentials from the stack's environment](/ddev-sync/guide/docker-endpoint/#credentials-from-the-stacks-environment).

### Endpoint export env variable unset

**What you see:** in the endpoint container's log, `ddev-sync-endpoint: DDEV_SYNC_EXPORT_ENV lists <name>, but <name> is not set in this container.` The container exits.

**Why:** a name in the list has no value on the endpoint. Variables set on the application's service are not set on the endpoint's: each service gets its own.

**Fix:** pass the variable to the endpoint through `environment:` or `env_file:`, as for the application, or remove it from the list. A variable that is set but empty is not refused here; the sync reports it later under [Variable missing in the remote env file](#variable-missing-in-the-remote-env-file).

### Endpoint export env value has a newline

**What you see:** in the endpoint container's log, `ddev-sync-endpoint: <name> holds a line break, which the handover file cannot carry: it keeps one variable per line.` The container exits. Under `DDEV_SYNC_EXPORT_ENV: all` the container starts, and a sync that reads such a variable as a database credential stops in preflight with `<name> holds a line break, so the endpoint left it out of /run/ddev-sync/app.env`.

**Why:** the value of a listed variable contains a line break, for instance a multi-line secret. Under `all` the endpoint leaves such a value out instead of stopping. The message names the variable and never the value.

**Fix:** use a value without a line break for the variable, or leave it out of the list if the sync does not need it.

### Endpoint handover file unreadable

**What you see:** `/run/ddev-sync/app.env cannot be read as a handover file: <reason>`

**Why:** the sync found the file the endpoint writes from `DDEV_SYNC_EXPORT_ENV`, but it is not in the format the endpoint writes: the reason names which: `it does not start with the handover marker` (also what a cut-off file reports) or `it has a line that is not NAME=value`. Something other than the endpoint wrote or changed it.

**Fix:** restart the endpoint, which rewrites the file, and make sure nothing else writes to `/run/ddev-sync/`. If you named the file yourself in `database.env_file`, point that at a real `.env` or remove it.

## Init

### No terminal for init

**What you see:** `'ddev sync init' asks its questions in a terminal, and none is attached, so there is nothing to ask and nothing was written.`

**Why:** `init` is interactive and cannot be scripted.

**Fix:** run it from an interactive shell, or add the target to `.ddev/ddev-sync.yaml` by hand from the commented example.

Other init messages:

- **`nothing was written`** followed by a reason: a declined project type, a target name that exists, or Deployer hosts that could not be read. Nothing changed; fix the cause and run again.
- **`writing the target … produced a file the loader rejected, so nothing was changed`**: `init` verifies its edit and rolls it back. It prints the block to add yourself.
- **`the target 'X' is in .ddev/ddev-sync.yaml, but it could not be checked`**: the target was written. Edit it, then run `ddev sync --target X doctor`.
- **`Those credentials did not work against the target, so they were not written`**: check them and run `init` again.

## Profiles and features

- **`unknown profile 'x'; available profiles: …`**: `--type` or `project.type` is not one of the profiles. See [Frameworks](/ddev-sync/guide/frameworks/).
- **`version 'x' is not a major version number`**: `--framework-version` takes a major, such as `12`.
- **`unknown feature 'x'; available features: …`**: check `--features` or `features:`.
- **`feature 'x' has no setting a; it accepts: script`**, **`applies only to laravel`**: a feature setting or profile the feature does not have.
- **`no lockfile found`**: a feature that runs a package manager needs `package-lock.json`, `yarn.lock` or `pnpm-lock.yaml`.

## Add-on

### SSH agent switched off

**What you see:** at `ddev start`, `ddev-sync: DDEV's ssh agent is switched off, and ddev-sync needs it`.

**Why:** `ddev-ssh-agent` is listed in `omit_containers`.

**Fix:** remove it from `omit_containers` wherever it appears, then `ddev restart`.

### Sidecar image not found

**What you see:** at `ddev start`, `ddev-sync: could not read /etc/passwd from the image <image>`, with Docker's message.

**Why:** the image name or version is wrong, or it cannot be pulled. See the [Docker images reference](/ddev-sync/reference/docker-images/).

**Fix:** check `DDEV_SYNC_IMAGE` and `DDEV_SYNC_VERSION` in `.ddev/.env.local`, or reinstall the add-on.

Other add-on messages, all at `ddev start` and all prefixed `ddev-sync:`:

- **`could not read the group of /var/run/docker.sock - is Docker running?`**: start Docker.
- **`HOME is not set`**: DDEV's hook ran without a home directory.
- **`<path> is a directory, which Docker creates when the service starts before this script has run`**: remove that directory (it may need `sudo`) and start again.
- **`DDEV_SYNC_DOCKER_GID … not set`** (Docker Compose's own message, without the `ddev-sync:` prefix): run `ddev restart`, or reinstall the add-on if the file `prepare-sidecar.sh` is missing.
