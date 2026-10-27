---
title: Your first sync
description: Create your first target with ddev sync init, check it with doctor, preview it with --dry-run, and run it.
sidebar:
  order: 3
---

This walks through one project from a fresh install to a finished sync. Make sure the [installation](/ddev-sync/getting-started/installation/) is done, your key is loaded with `ddev auth ssh`, and the project has been restarted.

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

Rows you can see: `ssh connection`, `deploy path`, `disk space` (fails under 2 GB free), `path readable`, `credentials`, `sanitize tables`, `web container` and `ssh agent`. A row is left out when its probe could not run. Fix every red row before you continue.

## 3. Preview with --dry-run

```bash
ddev sync --dry-run
```

This prints the plan and runs nothing: every step, where it runs, the exact command, and which layer, a profile or a built-in default, contributed it. It is the same plan the real run executes, so what you read is what would happen.

Add `-v` to see more detail for each step. One caveat: if the target is read from Deployer, even a dry run asks Deployer where it deploys, which evaluates your `deploy.php`.

## 4. Run the first sync

```bash
ddev sync
```

With several targets and no `--target`, you are asked which one. Then you are asked what to sync. `db`, `files` and `sanitize` are ticked; `s3` and `setup` are offered when the project has work for them but are not ticked. Without a terminal, pass `--steps` (for example `--steps=db,files,sanitize`), or `--yes` to take every available group.

:::note
`--yes` selects **all** available groups, including `setup` and `s3`, and skips the confirmation before the local database is dropped. Use `--steps` when you want fewer.
:::

Each step prints a status: `..` while running, then `OK`, `FAIL` or `--` when skipped. A failed step prints what went wrong underneath.

### The unsanitized warning

If the run did not include the `sanitize` step, it ends with:

```
! data from production is on your machine and was not sanitized
```

The stage name in the message is the one you gave the target. It means exactly what it says: production data, including personal data, is now in your local database. Run again with `sanitize` included, or switch it off on purpose in your configuration. If a `sanitize.disable_*` switch is set, every run names the switch and the file it came from.

## Next

[Updating](/ddev-sync/getting-started/updating/) covers newer versions and local builds.
