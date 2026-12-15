---
title: Install
description: Install Radarix with Homebrew or from GitHub Releases on macOS 15 or newer.
sidebar:
  order: 2
---

Radarix ships as a ready-made app. You do not need any development tools to run it.

## System requirements

- **macOS 15 or newer.**

## Install with Homebrew

Add the NoiXdev tap, then install the cask:

```bash
brew tap noixdev/tap
```

```bash
brew install --cask radarix
```

## Download and install

1. Download the latest DMG from the [releases page](https://github.com/NoiXdev/radarix/releases).
2. Open it and drag **Radarix** into **Applications**.
3. Eject the disk image and start Radarix from Applications.

The app is signed and notarized.

## First start

Radarix opens its main window and puts an icon in the menu bar. Closing the window does not quit the app. Radarix keeps syncing from the menu bar. To quit, choose **Quit Radarix** in the menu bar popover.

To start Radarix when you log in, turn on **Open at login** in [Settings](/radarix/reference/settings/).

## Update

Radarix tells you when a newer version is out. See [Updates](/radarix/guide/updates/). With Homebrew:

```bash
brew upgrade --cask radarix
```

## Next step

[Sign in to GitHub](/radarix/getting-started/sign-in/).
