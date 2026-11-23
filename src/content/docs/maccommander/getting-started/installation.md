---
title: Installation
description: Download MacCommander from GitHub Releases and install it on a Mac with Apple silicon and macOS 15 or newer.
sidebar:
  order: 2
---

MacCommander ships as a ready-made app. You do not need any development tools to run it.

## System requirements

- **macOS 15 or newer.**
- **A Mac with Apple silicon.** Release builds are not universal, so they do not run on Intel Macs.

## Download and install

1. Download the latest DMG from the [releases page](https://github.com/NoiXdev/mac-commander/releases).
2. Open it and drag **MacCommander** into **Applications**.
3. Eject the disk image and start MacCommander from Applications.

The app is signed and notarized, so macOS opens it without a Gatekeeper warning.

## Verify the install

You can check the signature of a release build yourself:

```bash
spctl -a -vvv -t install /Applications/MacCommander.app
```

On a signed and notarized build the command reports that the app is accepted.

## Updating

Download the new DMG from the [releases page](https://github.com/NoiXdev/mac-commander/releases), quit MacCommander, and drag the new version into Applications. What changed in each release is in the [changelog](/maccommander/reference/changelog/).

## Build it yourself

If you prefer to build MacCommander from its source, see [Build from source](/maccommander/reference/build-from-source/).
