---
title: CLI commands
description: Every dotfix command and its options.
sidebar:
  order: 1
---

```
dotfix <COMMAND>
```

| Command | What it does |
|---------|--------------|
| `status` | Show what differs between this machine and the repository |
| `apply` | Apply incoming changes and removals |
| `adopt` | Take locally installed packages or edited configs into the repository |
| `sets` | List or toggle this machine's sets |
| `doctor` | Verify the local setup |
| `init` | Set up dotfix on this machine |

## status

```bash
dotfix status [--json] [--write-status-line] [--no-sync]
```

Prints `everything in sync`, or one line per difference. See [Packages](/dotfix/guide/packages/) for what the markers mean.

| Option | Effect |
|--------|--------|
| `--json` | Machine-readable output |
| `--write-status-line` | Write the shell status line instead of printing a report — this is what the hourly agent runs |
| `--no-sync` | Skip the fetch-and-pull that normally runs first |

## apply

```bash
dotfix apply [--dry-run] [--yes] [--no-sync]
```

| Option | Effect |
|--------|--------|
| `--dry-run` | Show what would happen; change nothing |
| `--yes` | Do not ask for confirmation |
| `--no-sync` | Skip the fetch-and-pull that normally runs first |

## adopt

```bash
dotfix adopt [--set <name>] [--yes] [--no-sync]
```

Walks each difference and offers what can be done about it. `--set` chooses which set adopted packages land in; without it, the machine's first set is used.

## sets

```bash
dotfix sets
dotfix sets --enable <name>
dotfix sets --disable <name>
```

## doctor

```bash
dotfix doctor [--install-agent]
```

Checks Homebrew, Git, the LaunchAgent, SSH key access, and whatever the machine's secret provider needs. `--install-agent` writes the LaunchAgent plist.

## init

```bash
dotfix init --set-up-new [--machine <name>] [--yes]
dotfix init --repo <url> [--machine <name>] [--yes]
```

| Option | Effect |
|--------|--------|
| `--set-up-new` | Build a new repository from what is installed here |
| `--repo <url>` | Clone an existing repository instead |
| `--machine <name>` | Name this machine; you are prompted if omitted |
| `--yes` | Do not ask for confirmation |
