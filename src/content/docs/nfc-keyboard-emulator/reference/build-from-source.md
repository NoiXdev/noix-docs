---
title: Build from Source
description: How to build nfc-keyboard-emulator from source using Rust stable and Node.js 20+, run it in dev mode, and produce a release bundle.
sidebar:
  order: 4
---

Build nfc-keyboard-emulator from the [GitHub repository](https://github.com/NoiXdev/nfc-keyboard-emulator) if you want to inspect the code, contribute, or produce your own binary.

## Prerequisites

| Tool | Version |
|---|---|
| Rust | stable (via [rustup](https://rustup.rs)) |
| Node.js | 20 or later |

Install the Tauri CLI and all JavaScript dependencies after cloning:

```bash
npm ci
```

## Run in development mode

Starts the Vite dev server and the Tauri shell with live reload:

```bash
npm run tauri dev
```

## Build a release bundle

```bash
npm run tauri build
```

Output bundles are written to `src-tauri/target/release/bundle/`. The exact formats depend on the platform (`.dmg` / `.app` on macOS; `.msi` / `.exe` on Windows).

## Run the tests

```bash
npm test
```

This runs the frontend unit tests with Vitest.

For the Rust backend:

```bash
cd src-tauri && cargo test && cargo clippy -- -D warnings && cargo fmt --check
```

A hardware smoke test (requires a physical 13.56 MHz card reader with a card) runs behind an environment flag:

```bash
NFC_HW_TEST=1 cargo test --manifest-path src-tauri/Cargo.toml reader_pcsc::hw_tests -- --ignored --nocapture
```

## Code signing and notarization

:::note
macOS signing and notarization are performed in CI only when the signing secrets are configured in the build environment. A locally-built macOS binary is unsigned. Windows builds are unsigned.
:::

An unsigned macOS build may require a one-time right-click → **Open** to bypass Gatekeeper. See [Installation](/nfc-keyboard-emulator/getting-started/installation/) for details.
