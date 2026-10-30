---
title: Changelog
description: Release history for nfc-keyboard-emulator — links to the canonical changelog on GitHub.
sidebar:
  order: 7
---

The canonical changelog is maintained in the application repository and follows the [Keep a Changelog](https://keepachangelog.com) format with [Semantic Versioning](https://semver.org). Commits follow the [Conventional Commits](https://www.conventionalcommits.org) convention, and the changelog is generated automatically via the `changelog.yml` workflow.

**[View the full changelog on GitHub](https://github.com/NoiXdev/nfc-keyboard-emulator/blob/main/CHANGELOG.md)**

## Current release

**1.0.0** — First public release.

Highlights:

- Read NFC card UIDs from any PC/SC reader (verified with the ACS ACR122U) and type them into the focused input field.
- Configurable output format: case, separator, byte order, prefix, and trailing key, with a live preview.
- Live scan log with timestamp, reader, UID, and status; CSV export.
- Scanner selection with hot-plug detection and an arm/disarm typing safety toggle.
- System tray with close-to-tray behaviour and optional launch on login.
- macOS (signed + notarized) and Windows builds.

For the complete entry with all details, see the [CHANGELOG.md on GitHub](https://github.com/NoiXdev/nfc-keyboard-emulator/blob/main/CHANGELOG.md).
