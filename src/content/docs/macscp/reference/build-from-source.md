---
title: Build from source
description: Build macSCP, run its tests, and assemble a runnable app bundle.
sidebar:
  order: 6
---

macSCP is a Swift package. You need [Swift 6](https://www.swift.org/download/) (swift-tools 6.0) and macOS 15 or newer.

## Build

```bash
swift build -c release
```

The binary lands at `.build/release/macscp-cli` — the app's CLI companion — and `scripts/package-app` assembles a runnable `macSCP.app` under `dist/`.

## Test

```bash
swift test
```

The unit suite runs everywhere. Two suites are gated behind environment variables because they need more than a plain checkout:

```bash
docker compose -f docker/test-server/compose.yml up -d
MACSCP_ITEST=1 swift test
```

The Docker rig brings up SSH (two servers, for remote-to-remote transfers), MinIO (S3), and an Apache/mod_dav WebDAV server with a Basic, a Digest, and a TLS vhost — the TLS certificate is generated fresh at container start and never committed. A Nextcloud container sits behind a compose profile, since it exists only to produce one real PROPFIND response the WebDAV parser's test fixture is checked against — it stays out of the normal `up -d` so that command remains fast:

```bash
docker compose -f docker/test-server/compose.yml --profile nextcloud up -d nextcloud
```

:::note
The quoting tests in `Tests/macSCPCoreTests/ShellQuotingExecutionTests.swift` run `/bin/bash` on every `swift test` — they are ungated on purpose, because a proof you have to switch on is not a proof. A few of them **deliberately execute an attack payload**: each runs in its own fresh temporary directory with no stdin and no inherited output, and every payload writes a marker file there and nothing else.
:::

## The gated suites

| Variable | What it gates |
|---|---|
| `MACSCP_ITEST=1` | Integration tests against the Docker SSH/S3/WebDAV rig. |
| `MACSCP_KEYCHAIN=1` | Tests that write to the real macOS Keychain. |
| `MACSCP_PIPE_TIMING=1` | One gated case that counts pipe chunks from the CLI's line-buffered stdout. |
| `MACSCP_SATURATION=1` | One test that parks the whole GCD global queue to prove the subprocess runner's readers need no thread — run it alone, it cannot share a parallel run. |

## Contributing

Issues and pull requests are welcome at [github.com/NoiXdev/macSCP](https://github.com/NoiXdev/macSCP). The project uses Conventional Commits; the commit messages and all code comments are English.
