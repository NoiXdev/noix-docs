---
title: Installation
description: Add ddev-sync to a DDEV project, load your SSH key, and prove with doctor that the install works.
sidebar:
  order: 2
---

## Requirements

- **DDEV v1.25.0 or newer.** The add-on checks this when you install it. It has been exercised on macOS with Docker Desktop and DDEV v1.25.4; other setups are untested.
- **An SSH key in DDEV's agent.** The sync container reaches remote hosts through DDEV's SSH agent. It cannot see key files in your `~/.ssh` or entries in `~/.ssh/config`.
- **DDEV's SSH agent must not be switched off.** If `ddev-ssh-agent` appears in `omit_containers` anywhere, a project with the add-on installed will not start. The error names what to remove.

### Database support

The local database calls speak MariaDB's client protocol.

- Connections have been measured against DDEV's MariaDB 10.8, 10.11 and 11.8.
- A DDEV project that uses MySQL 8.0 as its local database is refused: its accounts use an authentication plugin the sync container's client cannot load.
- MySQL 5.x connects but is otherwise not covered.
- PostgreSQL is not supported.

ddev-sync does not check the project's database type up front, so an unsupported project fails at the first local database call.

## Install

From the project directory:

```bash
ddev add-on get NoiXdev/ddev-sync --version v0.1.0-rc.4
```

While ddev-sync is in release candidates, install with an explicit version like this. Once a final release exists, `ddev add-on get NoiXdev/ddev-sync` without `--version` takes the latest one.

No `.ddev/.env` lines are needed: the add-on names the image version it shipped with. The first start pulls that image, which can take a moment.

Then load your key and restart:

```bash
ddev auth ssh
ddev restart
```

The install prints these steps again, followed by `ddev sync init`, which is covered in [Your first sync](/ddev-sync/getting-started/first-sync/).

## Prove it works

Run:

```bash
ddev sync doctor
```

`doctor` probes a target without changing anything and prints a checklist. For the installation itself, look at two rows:

- **`web container`** is `OK` when the sync container can reach your project's web container.
- **`ssh agent`** is `OK` when the agent socket is available to it.

If both are `OK`, the install works. Without a reachable remote, the `ssh connection` row will fail, and that is expected: it says nothing about the installation.

## Who owns which file

The install puts files into `.ddev/`. Some belong to the add-on and some to you.

| File | Owner | Notes |
|---|---|---|
| `.ddev/ddev-sync.yaml` | You, committed with the project | Created once from a commented template, never overwritten, and kept when you remove the add-on. |
| `.ddev/ddev-sync/local.yaml` | You, this machine only | Database credentials and S3 keys. The add-on's `.gitignore` already excludes it. |
| `~/.ddev/ddev-sync/config.yaml` | You, per machine | Optional global file for targets, so hosts and users are not committed. The sync container reads it but never writes it. |
| `.ddev/.env.local` | You and the add-on | You may set `DDEV_SYNC_IMAGE` and `DDEV_SYNC_VERSION` here. The add-on rewrites `DDEV_SYNC_DOCKER_GID` and `DDEV_SYNC_HOST_HOME` on every start. |
| `.ddev/docker-compose.ddev-sync.yaml`, `.ddev/config.ddev-sync.yaml`, `.ddev/commands/sync/sync`, `.ddev/ddev-sync/prepare-sidecar.sh`, `.ddev/ddev-sync/ddev-sync.example.yaml`, `.ddev/ddev-sync/.gitignore` | The add-on | Marked `#ddev-generated`. DDEV replaces them on update and deletes them on removal. Do not edit them. |
| `.ddev/ddev-sync/passwd`, `.ddev/ddev-sync/home/` | Generated, this machine only | Written on every start. `home/` holds the `known_hosts` file. Both are git-ignored. |

:::note
A reference copy of the template lives at `.ddev/ddev-sync/ddev-sync.example.yaml` and is replaced on every update. Your own file is `.ddev/ddev-sync.yaml`.
:::

## SSH never asks questions

Every connection runs without prompts. A host seen for the first time is trusted and remembered; a host whose key has **changed** is refused, and `doctor` reports it on the `ssh connection` row. Passwords, passphrases and host-key questions are never asked, so a key with a passphrase has to be added to the agent first with `ddev auth ssh`.

## Removing the add-on

```bash
ddev add-on remove ddev-sync
```

This deletes the add-on's own files and the generated `passwd` and `home/` entries, and takes its two lines out of `.ddev/.env.local`. Your `.ddev/ddev-sync.yaml` and `.ddev/ddev-sync/local.yaml` stay where they are.

## Next

[Your first sync](/ddev-sync/getting-started/first-sync/).
