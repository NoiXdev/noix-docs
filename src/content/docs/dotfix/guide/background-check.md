---
title: The background check
description: What runs hourly, what the shell status line tells you, and how to keep it working.
sidebar:
  order: 6
---

dotfix installs a LaunchAgent that runs at login and once an hour. It fetches your repository, compares it against the machine, and writes a single status line — it never installs or removes anything on its own.

## The status line

A shell fragment prints that line in new terminals when something differs, and prints nothing at all when everything is in sync. It is a file read, not a process, so it costs nothing per tab.

## Checking on it

```bash
dotfix doctor
```

The two failures worth naming are both silent otherwise:

**A LaunchAgent does not inherit your interactive `PATH`.** It runs with a minimal environment, so a `dotfix` that works in your terminal can be invisible to the agent. dotfix records the `PATH` it was installed with; `doctor` checks it still resolves.

**It may not reach your SSH key.** An agent has no terminal to unlock a passphrase-protected key. `doctor` checks that your SSH configuration persists keys in the Keychain (`AddKeysToAgent` and `UseKeychain`), and the setup screen can generate a passphrase-less [deploy key](/dotfix/getting-started/another-machine/) scoped to the one repository when that is what it takes.

## Reinstalling it

```bash
dotfix doctor --install-agent
```

Useful after moving the `dotfix` binary, or if setup finished without it — which happens when the command-line tool was not installed at the time.

:::caution
The app's login item and this agent are different things with similar names. Removing the LaunchAgent because the app starts anyway disables the hourly check and the status line.
:::

## Next steps

- [The menubar app](/dotfix/guide/menubar-app/).
- [Troubleshooting](/dotfix/reference/troubleshooting/).
