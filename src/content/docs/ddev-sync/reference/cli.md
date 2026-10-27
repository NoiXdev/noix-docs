---
title: Command line
description: Every ddev sync command and option with its default, the exit codes, and the colour environment variables.
sidebar:
  order: 2
---

`ddev sync` runs inside the add-on's sync container. Its options belong to `ddev sync` itself, not to the subcommands.

:::caution
Put every option **before** the subcommand: `ddev sync --target=production doctor`, not `ddev sync doctor --target=production`. A misplaced option fails with `No such option` and a hint saying it must precede the subcommand.
:::

DDEV splits arguments at spaces, so a value with a space in it, such as `--target "a b"`, arrives as two words.

## Commands

| Command | What it does |
|---|---|
| `ddev sync` | The interactive sync: pick a target if there are several, tick the step groups, then run. |
| `ddev sync init` | A wizard that writes one target into `.ddev/ddev-sync.yaml` and then runs `doctor` against it. Needs a terminal. See [Your first sync](/ddev-sync/getting-started/first-sync/). |
| `ddev sync doctor` | Probes a target read-only and prints a checklist. Exits 0 only if every row passes. |
| `ddev sync targets` | Lists every target from all layers with its endpoint and the file that defines it. A `deployer:` target is not resolved. |
| `ddev sync build` | Rebuilds the frontend only. Shorthand for `--steps=setup --features=node-build --only-feature-setup`, and refused when combined with `--steps`, `--features`, `--no-features` or `--only-feature-setup`. |
| `ddev sync help [COMMAND]` | The same as `--help`; `ddev sync help doctor` shows one command. |

### The doctor checklist

Rows whose probe cannot run are left out. `ssh connection` (labelled `sync endpoint` for a Docker endpoint), `deploy path`, `disk space` (fails under 2 GB free), `path readable`, `credentials`, `sanitize tables` (also checks columns named by `fake` rules), `web container` and `ssh agent`. Without a reachable remote only `ssh connection` fails; that says nothing about the installation. Each failing row links to its entry in [Troubleshooting](/ddev-sync/reference/troubleshooting/).

## Options

These apply to `ddev sync` and are given before any subcommand.

| Option | Default | Meaning |
|---|---|---|
| `--target TEXT` | the only target, otherwise a picker | Which target to use. With none or several defined and no terminal, it is an error. |
| `--steps TEXT` | the picker | Comma list from `db`, `files`, `s3`, `sanitize`, `setup`. Only groups the project has work for are accepted. `preflight` always runs. |
| `--features TEXT` | detection | Comma list of features; replaces detection. A blank value is refused. |
| `--no-features` | off | Turn feature detection off for this run. Cannot be combined with `--features`. |
| `--only-feature-setup` | off | Run only the setup commands that features contribute. |
| `--type TEXT` | detected | Force the profile: `typo3`, `laravel`, `wordpress`, `symfony`, `shopware6`, `drupal` or `generic`. |
| `--framework-version TEXT` | detected | Force the framework's major version. |
| `--dry-run` | off | Print the plan and run nothing. A `deployer:` target is still resolved, which evaluates `deploy.php`. Also validates the `sanitize.disable_*` switches. |
| `--yes` | off | Take every default and skip prompts: it selects **all** available step groups, skips the "drop local database" and environment-diff confirmations. |
| `-v`, `--verbose` | off | Repeatable. `-v` shows each step's plan, `-vv` also command output, `-vvv` also each command line and step durations. Secrets are shown as `***`, and output of commands that carry credentials is withheld. |
| `--home PATH` | your home | Where the global layer `.ddev/ddev-sync/config.yaml` is read from. The `ddev sync` wrapper sets it. |
| `--project-root PATH` | `/var/www/html` | The project mount in the sync container. |
| `--profile-root PATH`, `--feature-root PATH` | the shipped ones | Where profile and feature files are read from. For development. |
| `--version` | | Prints the version. |
| `-h`, `--help` | | Prints help. |

`init` refuses `--target`, `--steps`, `--features`, `--no-features`, `--only-feature-setup`, `--dry-run` and `--yes`, because it asks for what it needs. `--type` and `--framework-version` are allowed.

The step picker pre-ticks `db`, `files` and `sanitize`; `s3` and `setup` are offered when the project has work for them but are not ticked. See [Syncing](/ddev-sync/guide/syncing/) for the groups and their order.

## Output

Each step shows `..` while running, then `OK`, `FAIL` or `--` for skipped. After a failing step the later ones are skipped. Every error ends with a `More:` link to its entry in [Troubleshooting](/ddev-sync/reference/troubleshooting/).

## Exit codes

| Code | Meaning |
|---|---|
| `0` | Success. |
| `1` | A failed step, a failing `doctor` row, or any other error. |
| `2` | A usage error, such as an unknown or misplaced option. |
| `130` | Interrupted with Ctrl-C. The message says what state the local database is in and what to re-run. |

## Colour

| Variable | Effect |
|---|---|
| `NO_COLOR` | Any non-empty value turns colour off. |
| `FORCE_COLOR` | Any non-empty value turns colour on; `0` turns it off. |
| `TERM=dumb` | Colour and the progress spinner are off. |

Otherwise colour is on when the output is a terminal. There is no command-line option for colour.

## Next

- [Configuration](/ddev-sync/reference/configuration/)
- [Troubleshooting](/ddev-sync/reference/troubleshooting/)
