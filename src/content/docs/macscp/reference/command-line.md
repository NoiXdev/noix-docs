---
title: Command line (macscp-cli)
description: Reference for the macscp-cli companion — commands, options, secrets, exit codes, and shell completion.
sidebar:
  order: 1
---

`macscp-cli` is a small command-line companion. It ships **inside the app bundle**, so installing macSCP installs it too:

```bash
/Applications/macSCP.app/Contents/MacOS/macscp-cli ls prod:/var/www
```

The CLI works only with sessions already saved by the app — there is no way to pass a host and password directly on the command line. Point it at one with `name:/path`.

## Installing the shortcut

For everyday use, put it on your `PATH` once. The easiest way is **Settings → Command Line → Install**: it creates a shortcut at `~/.local/bin/macscp-cli` and tells you afterwards whether that shortcut still points at the app you are running — handy after moving the app or installing a new version, when an old shortcut would silently keep starting the previous copy. Use **Repair** to point it at the current one.

`~/.local/bin` has to be part of your shell's `PATH` for the command to be found. macSCP does not edit your shell configuration; if the folder is not listed yet, add it yourself:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

If you would rather install system-wide, run this yourself — macSCP never asks for administrator rights, and the same command is shown ready to copy in Settings → Command Line:

```bash
sudo mkdir -p /usr/local/bin
sudo ln -sf /Applications/macSCP.app/Contents/MacOS/macscp-cli /usr/local/bin/macscp-cli
```

Building from source also produces it, at `.build/release/macscp-cli`.

## Shell completion

Set up tab completion from **Settings → Command Line → Shell Completion**: pick your shell there and copy the line it shows. For zsh, that line is:

```bash
source <(macscp-cli --generate-completion-script zsh)
```

Paste it into your shell's startup file (`~/.zshrc`, `~/.bashrc`, or `~/.config/fish/config.fish`); bash and fish each have their own line shown there, in the form that shell expects. The line asks the installed tool for its current completion every time a shell starts, so an update never leaves a stale script behind, and it also offers the saved session names for the `name:` half. The completion reads the session list only — no secret, no connection.

## Commands

| Command | Effect |
|---|---|
| `sessions [--group <g>] [--kind <k>] [--name <text>] [--tag <t>]` | List the saved sessions, optionally filtered. Reads no secret and opens no connection. |
| `sessions add <name> …` / `sessions edit <name> …` / `sessions rm <name>` | Create, change, or remove a session. Writes the store, never a secret. |
| `ls <session>:<path>` | List a remote directory. |
| `get <session>:<path> <local dir>` | Download a remote file into a local directory (keeps its remote name). |
| `put <local file> <session>:<path>` | Upload a local file into a remote directory (keeps its local name). |
| `rm <session>:<path> [--recursive]` | Delete a remote file, or a whole directory with `--recursive`. |
| `mkdir <session>:<path>` | Create a remote directory. |
| `diagnose <session>` | Measure the path to a saved session's server, step by step. |
| `diagnose --host <host> [--port <n>] [--kind <k>]` | The same measurement for a machine no session was saved for. |
| `tunnels list/add/edit/rm [--session <s>]` | List, create, edit, or remove tunnel profiles over the app's store. |
| `tunnels start <profile> --session <s>` | Hold a forwarding open in the foreground, the way `ssh -L` does. |

`get`/`put` take `--on-conflict fail|skip|overwrite` for what to do when the destination already exists (`fail` is the default — nothing is overwritten unless asked). `ls`, `sessions` and `diagnose` take `--json` to emit one JSON object per line instead of columns, for scripting.

`diagnose` prints one row per step as it finishes — the name lookup, the connection attempt, the echo, the app's own login and the route to the server — and `--scope ping|trace|dial|contributions` narrows it to one of them, out of the default `complete`, which runs every step. It never remembers a server's identity on your behalf: a server this app has not been introduced to is reported as such, and no flag here changes that.

`sessions add/edit/rm` and `tunnels …` write to the same files the app itself reads, and the app picks up what the command line wrote the next time it becomes active — no restart needed. Both refuse an empty value, an empty name and a port outside 1–65535.

## Secrets

A session's password or key passphrase is looked up in this order, stopping at the first one that answers:

1. An explicit `--password-command <cmd>` — the command's own stdout, trimmed.
2. An environment variable: `MACSCP_PASSWORD` for an SSH or WebDAV session, `AWS_SECRET_ACCESS_KEY` for an S3 one.
3. The keychain, same as the app itself uses.

A session authenticating through an SSH agent needs none of these — the agent supplies the key.

### The keychain prompt

The CLI reads the very same keychain items the app writes, and macOS asks your permission per item the first time a *different* program wants one. Choose **Always Allow** and the CLI is added to that item's access list for good — every later run reads it without a prompt, which is what makes unattended use (a cron job, a CI runner) possible at all, provided the login keychain is unlocked. It is while you are logged in; a job on a logged-out machine, or one started over SSH, still cannot reach it. **Deny** or **Allow Once** leaves the prompt in place for the next run, which will simply fail where no one can answer it.

That standing permission is tied to the CLI's code signature, so it holds for the signed copy shipped inside the app bundle; a `macscp-cli` you rebuilt yourself is a different signature and has to be confirmed again. For a machine that must never prompt, use `--password-command` or an environment variable instead and skip the keychain entirely.

## Host keys

The same first-connect trust-on-first-use rule as the app applies:

- An **unknown** host key is refused unless the CLI can either ask interactively or was given `--accept-new`.
- A host key that **changed** is always a hard stop, never something a flag can wave through.
- `--non-interactive` refuses to prompt even with a terminal attached; with no terminal at all (a cron job, a CI runner) the CLI refuses to prompt on its own.

## Exit codes

Stable and meant to be scripted against:

| Code | Meaning |
|---|---|
| 0 | Success. |
| 2 | Usage error (bad arguments, a directory where a file was expected, an empty destination). |
| 10 | Authentication failed. |
| 11 | Unknown host key, and nothing confirmed it (no terminal, or refused). |
| 12 | Host key changed since it was last trusted. |
| 13 | Connection failed. |
| 14 | The remote path was not found, or access to it was denied. |
| 15 | The destination already exists and `--on-conflict fail` (the default) was in effect. |
| 16 | `diagnose` finished, and at least one step failed or ran out of time. |
