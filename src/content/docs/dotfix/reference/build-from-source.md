---
title: Build from source
description: Build the dotfix command-line tool and the menubar app on macOS.
sidebar:
  order: 5
---

## Requirements

| | |
|---|---|
| **macOS** | 13 (Ventura) or later |
| **Rust** | Stable toolchain via [rustup](https://rustup.rs/) |
| **Node.js** | 22 or later — only needed for the menubar app |
| **Xcode command line tools** | `xcode-select --install` |

## The command-line tool

```bash
git clone https://github.com/NoiXdev/dotfix.git
cd dotfix
cargo install --path crates/cli
```

## The menubar app

```bash
cd app
npm install
CI=true npm run tauri build
```

The result is `target/release/bundle/macos/dotfix.app` and a disk image beside it.

:::caution
`CI=true` is not optional. Without it the packaging step runs an AppleScript to arrange the disk image's Finder window; that needs Automation permission and fails in a plain terminal session, leaving a mounted volume behind.
:::

## Running the checks

```bash
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo fmt --all -- --check
cd app && npm test
```

## Layout

| Path | What it holds |
|------|---------------|
| `crates/core` | The engine — drift detection, rendering, secrets, ports |
| `crates/cli` | The `dotfix` command-line tool |
| `app/src-tauri` | The menubar app's Rust side |
| `app/src` | The menubar app's React frontend |

The engine is shared, so the command-line tool and the app cannot disagree about what a change means.
