---
title: Updates
description: How Shotix tells you about a newer version, what the check sends, and how to turn it off.
sidebar:
  order: 4
---

Shotix takes full-page screenshots of websites at several sizes, in light and dark. It has no updater: it tells you when a newer version is out and never downloads or installs an update by itself. [Install Shotix](/shotix/getting-started/install/) first if you have not yet.

## How the check works

The app asks GitHub for the latest release of Shotix when it starts, and then once a day while it is open. The request carries no account, no sign-in and none of your data: it is an ordinary web request, and like any web request it shows GitHub your IP address and, in its header, the Shotix version you use. If the check fails, for example when you are offline, Shotix says nothing and tries again at the next check.

Pre-releases are not offered. The `shotix` command never checks for updates.

## The notice

When a newer version is out, a notice appears in the window: "Version … is out", with "You are on …" and your version.

- **Download** opens the release page on GitHub in your browser.
- Dismissing the notice hides it for this version. It comes back for the next one.

## Turn it off

Open **Advanced settings** and turn off **Check for updates**. Shotix then makes no request at all, and the notice goes away.

## Install the update

- **Installed with Homebrew:**

  ```bash
  brew upgrade --cask shotix
  ```

- **Installed from the DMG, the Windows installer or a Linux package:** choose **Download** in the notice, or open the [releases page](https://github.com/NoiXdev/shotix/releases), and install the new version as on [Install](/shotix/getting-started/install/).

Your collections, presets and settings are kept.
