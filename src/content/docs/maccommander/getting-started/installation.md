---
title: Installation
description: Install MacCommander with Homebrew or from GitHub Releases on macOS 15 or newer, and keep it up to date.
sidebar:
  order: 2
---

MacCommander ships as a ready-made app. You do not need any development tools to run it.

## System requirements

- **macOS 15 or newer.**
- **Apple silicon or Intel.** Releases after 0.1.1 are universal. Version 0.1.1 runs on Apple silicon only.

## Install with Homebrew

MacCommander is in the NoiX tap. Add the tap and trust it once, then install:

```bash
brew tap NoiXdev/tap
```

```bash
brew trust --tap NoiXdev/tap
```

```bash
brew install --cask maccommander
```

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

## Updates

MacCommander looks for a new release at launch, at most once a day, and tells you when one is out. **MacCommander → Check for Updates…** looks right away. The app never downloads or installs anything itself. The automatic check can be turned off in **Settings → General**; what it sends is on [Data and privacy](/maccommander/reference/data-and-privacy/#network-connections).

To update:

- **Installed with Homebrew:** run `brew upgrade --cask maccommander`.
- **Installed from the DMG:** choose **Open Release Page** in the update notice, download the new DMG, quit MacCommander, and drag the new version into Applications.

What changed in each release is in the [changelog](/maccommander/reference/changelog/).

## Build it yourself

If you prefer to build MacCommander from its source, see [Build from source](/maccommander/reference/build-from-source/).
