---
title: Your first sync
description: Create your first target with ddev sync init, check it with doctor, preview it with --dry-run, and run it.
sidebar:
  order: 3
---

This walks through one project from a fresh install to a finished sync. Make sure the [installation](/ddev-sync/getting-started/installation/) is done, your key is loaded with `ddev auth ssh`, and the project has been restarted.

A sync drops and recreates your local database. That is the point of it, and it is also why the first run against a new target should be the one that changes nothing. The steps below go from `init` through `doctor` and `--dry-run`, which touch nothing, to the real run, and each tells you something the next one depends on.

## 1. Run init

```bash
ddev sync init
```

`init` is a wizard. It needs a terminal, so there are no flags to supply the answers with. It asks, in this order:

1. **The project type.** "This looks like typo3 12. Is that right?" Answering no writes nothing and tells you to set `project.type` and `project.version` yourself.
2. **The production URL**, only when a sanitize rule needs it.
3. **The environment file**, only when the sync would rewrite one and none exists.
4. **Which detected features to keep**, when any were found.
5. **A name for the target.** The default is `production`. Replacing an existing target asks for confirmation, and the default is no.
6. **Where the connection comes from.** Enter it by hand, or read it from Deployer. The Deployer option appears only when the project has a `deploy.php` or `deploy.yaml`.
7. **By hand:** host, user, port (default 22) and the remote path.
8. **The stage:** `production`, `staging`, `testing` or `dev`. It is informational and only affects the warning about unsanitized data.

Then `init` writes the target into `.ddev/ddev-sync.yaml`, keeping the comments in the file, and resolves it. If the database credentials cannot be found, it asks which `.env` file on the remote holds them, or lets you enter them. Credentials are tested with a real query before they are saved to `.ddev/ddev-sync/local.yaml`. For WordPress it can read them with WP-CLI instead.

It finishes by running `doctor` against the new target.

### What init does not ask

Some target options are not part of the wizard. Edit the file by hand for any of these:

- the Docker provider for hosts that run in Docker,
- `ssh_alias`, which the sync container cannot use anyway because it has no `~/.ssh/config`,
- a jump host,
- `extends`,
- `layout`.

`init` also never writes `~/.ddev/ddev-sync/config.yaml`, because the sync container only mounts it read-only. When it finishes, it advises moving host and user there so they are not committed with the project.

The flags `--target`, `--steps`, `--features`, `--no-features`, `--only-feature-setup`, `--dry-run` and `--yes` are refused together with `init`.

## 2. Run doctor

```bash
ddev sync doctor
```

`doctor` is read-only. It prints a checklist and exits 0 only when every row passes. If you have several targets, put the flag before the command:

```bash
ddev sync --target=production doctor
```

:::caution
Options such as `--target` belong **before** the subcommand. `ddev sync doctor --target=production` fails with a hint saying so.
:::

Rows you can see: `ssh connection`, `deploy path`, `disk space` (fails under 2 GB free), `path readable`, `credentials`, `sanitize tables`, `web container` and `ssh agent`. A row is left out when its probe could not run. Fix every red row before you continue. The [command line reference](/ddev-sync/reference/cli/#the-doctor-checklist) says what each row checks.

An all-`OK` run looks like this. The values are illustrative:

```
  Doctor for target 'production'

  OK    ssh connection    web01.example
  OK    deploy path       /srv/app/
  OK    disk space        184 GB free
  OK    credentials       env: acme@db.internal:3306/acme_prod
  OK    sanitize tables   3 required tables present
  OK    web container     ddev-acme-web answers
  OK    ssh agent         /home/.ssh-agent/proxy-socket
```

This is the step that catches the failures worth catching before gigabytes move: an unreachable host, a wrong deploy path, too little disk space, credentials that do not resolve and, the one that only shows up here, a sanitize rule that requires a table the remote database does not have. A rule that cannot run is a rule that leaves production data in place, so `doctor` refuses to call that fine.

Under [`provider: docker`](/ddev-sync/guide/docker-endpoint/) three rows read differently, because the far side is a container in your production stack and not the host you connected to:

```
  OK    sync endpoint     prod.example
  OK    deploy path       /data/ (in the endpoint)
  OK    path readable
```

`sync endpoint` says the endpoint answered, which is more than the Docker host answering: the host may well be up while the endpoint is down. `deploy path` spells out that the path was read *inside* the container, the one place where intuition from a server target is wrong. `path readable` catches the likeliest misconfiguration of that provider, a path that exists but that the endpoint's own user cannot read, which would otherwise surface in the middle of the file transfer.

## 3. Preview with --dry-run

```bash
ddev sync --dry-run
```

This prints the plan and runs nothing: every step, where it runs, the exact command, and which layer, a profile or a built-in default, contributed it. It is the same plan the real run executes, so what you read is what would happen.

A plan looks like this, with the long ssh options shortened to `...`. Each line ends with the layer it came from:

```
  Plan for target 'production'        typo3@12
  acme  -  deploy@web01.example:22  /srv/app/
  Nothing will be executed.

   1  preflight     remote  ssh -o StrictHostKeyChecking=accept-new ... deploy@web01.example   [built-in]
   2  db.dump       remote  mysqldump --single-transaction $TYPO3_DB_NAME   [profile:typo3]
   3  db.download   -       streamed as part of db.dump into .ddev/.downloads/dump.sql   [built-in]
   4  db.import     local   mysql -h ddev-acme-db db < .ddev/.downloads/dump.sql   [built-in]
   5  files.sync    rsync   rsync -a --info=progress2 ... deploy@web01.example:/srv/app/public/fileadmin/ ...   [profile:typo3]
   6  files.sync    rsync   rsync -a --info=progress2 ... deploy@web01.example:/srv/app/public/uploads/ ...   [profile:typo3]
   7  sanitize      sql     10 rules: clear-be-sessions, clear-scheduler-tasks, ...   [profile:typo3]
   8  setup         web     composer install --no-interaction   [profile:typo3]
   9  setup         web     vendor/bin/typo3 extension:setup   [profile:typo3]
  10  setup         web     vendor/bin/typo3 cache:flush   [profile:typo3]

  Sources:  [built-in]   [profile:typo3]
```

Read three things in it:

- **The profile label** in the header, `typo3@12` above. If that is not the variant you expected, the rest of the plan is for the wrong framework version and nothing else you read matters. `--type` and `--framework-version` override what was detected.
- **The features**, listed above the steps with the reason each was detected. A frontend build you did not want adds minutes; `--no-features` turns detection off for a run.
- **The sanitize step's rules**, by name.

Add `-v` to show each step's plan detail. One caveat: if the target is read from Deployer, even a dry run asks Deployer where it deploys, which evaluates your `deploy.php`.

## 4. Run the first sync

```bash
ddev sync
```

On a project you can afford to break, start with the database only:

```bash
ddev sync --steps=db
```

With several targets and no `--target`, you are asked which one. Then you are asked what to sync. `db`, `files` and `sanitize` are ticked; `s3` and `setup` are offered when the project has work for them but are not ticked. Without a terminal, pass `--steps` (for example `--steps=db,files,sanitize`), or `--yes` to take every available group.

:::note
`--yes` selects **all** available groups, including `setup` and `s3`, and skips the confirmation before the local database is dropped. Use `--steps` when you want fewer.
:::

You are asked to confirm before the local database is dropped. When the database-only run looks right, add the rest, for example `--steps=db,files,sanitize`.

`setup` is deliberately not ticked by default. It runs `composer install`, migrations and frontend builds, usually by far the slowest part of a run, so add it when you want it.

Each step prints a status: `..` while running, then `OK`, `FAIL` or `--` when skipped. A failed step prints what went wrong underneath.

### The unsanitized warning

If the run did not include the `sanitize` step, it ends with:

```
! data from production is on your machine and was not sanitized
```

The stage name in the message is the one you gave the target. It means exactly what it says: production data, including personal data, is now in your local database. Run again with `sanitize` included, or switch it off on purpose in your configuration. If a `sanitize.disable_*` switch is set, every run names the switch and the file it came from.

## Afterwards

Check that sanitizing did what you expect, in whatever way suits your project. A look at the user table is enough:

```sql
SELECT email FROM users LIMIT 5;
```

Addresses should be unreachable ones, and password hashes should all be identical and useless. If they are not, the rules for your project type did not run or did not match your schema: see [Frameworks](/ddev-sync/guide/frameworks/) for what has been verified for your framework, and treat the copy as production data until you have sorted it out.

## When something goes wrong

- **It stops or hangs with no output.** With no terminal (a script, a CI job) nothing can answer a prompt. Pass `--target` and `--steps` explicitly; without them the run fails with a message saying so.
- **`--steps` refuses a step you named.** See [Choosing groups](/ddev-sync/guide/syncing/#choosing-groups).
- **A setup command fails.** The sync stops there, after the database has been imported and sanitized. Fix the command, then re-run with `--steps=setup` only.
- **You pressed Ctrl-C.** The message says where the run stopped and what state that leaves the local database in. Read it before the next step; [Ctrl-C](/ddev-sync/guide/syncing/#ctrl-c) lists the cases.
- **`Host key verification failed`, or a changed host key.** [Where known hosts are kept](/ddev-sync/guide/targets/#where-known-hosts-are-kept) explains how to tell a rebuilt server from an impostor and how to forget the old key.
- **Anything else.** Most errors end with a `More:` link to their entry in [Troubleshooting](/ddev-sync/reference/troubleshooting/).

## Next

[Updating](/ddev-sync/getting-started/updating/) covers newer versions and local builds.
