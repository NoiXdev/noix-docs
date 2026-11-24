---
title: Updates
description: How Radarix tells you about a newer version, what the check sends, and how to turn it off.
sidebar:
  order: 7
---

Radarix has no updater. It tells you when a newer version is out. It never downloads or installs anything by itself.

## How the check works

Radarix asks GitHub for the latest release of `NoiXdev/radarix` shortly after it starts and then once a day while it runs. The request is anonymous: it sends no sign-in and no token. If the check fails, for example when you are offline, Radarix says nothing and tries again at the next check.

A newer version is shown in two places:

- **Settings → General** says "Version X is available.", with **View release** and "Update with: brew upgrade --cask radarix".
- The last line of the menu bar popover says "Version X is available – View release".

There is no notification, no badge on the icon and no change to the widget. Pre-releases are not offered.

## Turn it off

Turn off **Check for updates** in **Settings → General**. Radarix then makes no request and the notice goes away. Turning it on checks again right away.

## Install the update

- **Installed with Homebrew:**

  ```bash
  brew upgrade --cask radarix
  ```

- **Installed from the DMG:** choose **View release**, download the new DMG from the [releases page](https://github.com/NoiXdev/radarix/releases), quit Radarix and drag the new version into **Applications**.
