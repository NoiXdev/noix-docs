---
title: Updating
description: How S3Manager notifies you of new versions and how to install updates.
sidebar:
  order: 3
---

S3Manager does not install updates in the background. It checks for new versions and tells you, and you decide when to download and install the update.

## How update checks work

On startup, S3Manager queries the [GitHub Releases API](https://github.com/NoiXdev/s3Manager/releases) to compare your installed version against the latest published release. This check runs **at most once per day** — if the app already checked today it will skip the startup check.

If a newer version is available, a message appears showing the new version number: *Update available: x.y.z*. To install it, go to **Settings** and click **Check for updates**.

### Checking manually

You can trigger an update check at any time from **Settings → Check for updates**. The result appears immediately below the button:

- *You're on the latest version*: no update needed.
- *Version x.y.z available*: a newer release exists. Click **Download & install** to download the installer for your system and open it; this button appears when the release has an installer for your operating system. Click **Download** to open the release page in your browser instead.
- *Update check failed*: the release server could not be reached. Try again later.

### Disabling startup checks

In Settings, turn off **Check for updates on startup** to stop automatic checks. You can still check manually at any time.

## Installing an update

The quickest way is **Settings → Check for updates → Download & install**. A progress bar shows the download; then the installer opens (*Installer opened — follow the steps to finish.*). Follow its steps.

To update by hand:

1. Go to [GitHub Releases](https://github.com/NoiXdev/s3Manager/releases) (or click **Download** in Settings).
2. Download the installer for your operating system.
3. Install it following the same steps as a fresh install — see [Installation](/s3manager/getting-started/installation/).

On **macOS** and **Linux**, replacing the existing app with the new version is sufficient. On **Windows**, re-running the installer updates the existing installation in place.

:::note
Your accounts, credentials, and settings are stored in a local database on your machine, with the secret keys encrypted by the operating system's credential store — they are not affected by reinstalling the app.
:::
