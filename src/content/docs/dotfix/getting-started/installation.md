---
title: Installation
description: Install the dotfix command-line tool and the menubar app on macOS.
sidebar:
  order: 2
---

dotfix ships as two pieces: the `dotfix` command-line tool and an optional menubar app. The command-line tool is the one that matters — the background check runs it, and it can do everything the app can.

## Requirements

| | |
|---|---|
| **macOS** | 13 (Ventura) or later, Apple silicon or Intel |
| **Homebrew** | Required. dotfix manages packages through it and will not set up without it. |
| **Git** | Required. Your configuration is an ordinary Git repository. |
| **GitHub CLI** (`gh`) | Optional. Only used to offer creating the remote repository for you during setup. |

## Build from source

Until the first signed release is published, building from source is the way to install dotfix. You need a [Rust toolchain](https://rustup.rs/).

```bash
git clone https://github.com/NoiXdev/dotfix.git
cd dotfix
cargo install --path crates/cli
```

This puts `dotfix` in `~/.cargo/bin`. Confirm it is on your `PATH`:

```bash
dotfix --version
```

:::note
The background check runs through a LaunchAgent, which does not inherit your interactive shell's `PATH`. dotfix records the `PATH` it was installed with, and `dotfix doctor` checks that the agent can still find everything it needs.
:::

## The menubar app

The app is optional. Build and install it from the same checkout:

```bash
cd app
CI=true npm run tauri build
cp -R ../target/release/bundle/macos/dotfix.app /Applications/
```

:::caution
`CI=true` is not optional here. Without it the packaging step runs an AppleScript to arrange the disk image's Finder window, which needs Automation permission and fails in a plain terminal session.
:::

Run the app from `/Applications` — it registers itself as a login item only from there, so a copy left in a build directory cannot claim your login item and then disappear on the next clean build.

## Updating

Pull and reinstall:

```bash
git pull
cargo install --path crates/cli --force
```

## Next steps

- [Set up your first machine](/dotfix/getting-started/first-machine/).
- Already have a dotfix repository? [Add another Mac](/dotfix/getting-started/another-machine/).
