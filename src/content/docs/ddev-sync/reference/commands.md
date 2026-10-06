---
title: Commands and options
description: Every subcommand and flag, and what each one is for.
sidebar:
  order: 2
---

:::note
The tool is reached as `ddev sync` inside a project where the [add-on is installed](/ddev-sync/getting-started/installation/), and the examples below use that form. Run from a checkout as `ddev-sync` (for development), it is the same surface. `--project-root` is unnecessary under the add-on: the companion container's working directory already is the project.

The add-on has been tried on one setup only, and no real sync against a real remote host has been run through it yet; see [what has and has not been tried](/ddev-sync/getting-started/installation/#what-has-and-has-not-been-tried).
:::

## Running a sync

With no subcommand, ddev-sync plans and runs a sync:

```bash
ddev sync --target production --steps db,files,sanitize
```

Leaving out `--target` or `--steps` makes it ask, provided you are in a terminal; `ddev sync` passes the terminal through, so the pickers appear. In a script or a CI job there is nothing to ask, so pass both — the run tells you so rather than waiting.

## Subcommands

| Command | What it does |
|---|---|
| `doctor` | Checks a target without changing anything: SSH, the deploy path, local disk space, and whether the tables your sanitize rules require exist on the remote. Under the add-on it also checks that the project's web container answers (which covers the Docker socket) and that DDEV's forwarded ssh agent is usable. Exits non-zero when a check fails. |
| `targets` | Lists every target you have defined and which configuration layer defined it. |
| `build` | Runs only the setup work a detected feature contributed — a frontend build, typically — without the rest of a sync. |

## Options

### Choosing what runs

| Option | Effect |
|---|---|
| `--target NAME` | Which target to pull from. Asked interactively when omitted, and skipped entirely when you have only one. |
| `--steps LIST` | Comma-separated: `db`, `files`, `s3`, `sanitize`, `setup`. Asked interactively when omitted. |
| `--dry-run` | Print the plan and execute nothing. Touches no file and does not connect to the remote. A target that [takes its connection from Deployer](/ddev-sync/getting-started/configuration/#taking-the-connection-from-deployer) is the one exception: it is resolved first, which runs `dep config` in the web container. |
| `--yes` | Assume every default and skip the prompts, including the confirmation before the local database is dropped. |

### Features

| Option | Effect |
|---|---|
| `--features LIST` | Use exactly these features, instead of detecting them. |
| `--no-features` | Detect nothing for this run. |
| `--only-feature-setup` | Restrict the setup step to commands that came from features, leaving the profile's own out. |

### Overriding what was detected

| Option | Effect |
|---|---|
| `--type NAME` | Override the project type from `.ddev/config.yaml`. |
| `--framework-version N` | Override the detected major version, which is what picks a profile variant such as `typo3@12`. |

### Paths

| Option | Effect |
|---|---|
| `--project-root PATH` | The project to sync. Defaults to `/var/www/html`, where DDEV mounts it, which is also the working directory under the add-on, so you will not normally set it. |
| `--home PATH` | Where to look for the global configuration, for testing a different one. |
| `--profile-root PATH`, `--feature-root PATH` | Where the shipped profiles and features live. You will not normally set these. |

### Everything else

| Option | Effect |
|---|---|
| `--version` | Print the version and exit. |
| `-h`, `--help` | Help for the whole tool, or for a subcommand: `ddev sync doctor --help`. |

## Colour

`ddev sync doctor` shows `OK` in green and `FAIL` in red, and only when its output goes to a terminal. Piped into a file or another command, it stays plain text.

Under the add-on, colour follows the terminal and nothing else: `NO_COLOR` and `FORCE_COLOR` set in your own shell are not passed through to `ddev sync`. Run from a checkout as `ddev-sync`, both are honoured: a non-empty `NO_COLOR` turns colour off, `FORCE_COLOR` turns it on without a terminal (`FORCE_COLOR=0` turns it off), and `TERM=dumb` turns it off.

## Exit codes

| Code | Meaning |
|---|---|
| `0` | Everything selected ran, or `doctor` found nothing wrong. |
| `1` | A step failed, a check failed, or something needed was not configured. The message says which. |
| `2` | The command line itself was wrong — an unknown option, or one placed after the subcommand when it belongs before it. |

These are the engine's own codes. **`ddev sync` collapses them to `0` or `1`**: whatever non-zero code the engine returned, the shell sees `1`. The real code is visible only in DDEV's own message, `exit status 2`, so read that message rather than `$?` when you need to tell a wrong command line from a failed step.

## Where options go

All options belong to the tool, not to its subcommands, so they go **before** the subcommand name:

```bash
ddev sync --target production doctor      # right
ddev sync doctor --target production      # wrong — "no such option"
```

The error for the second form says so explicitly, because the difference is easy to miss.
