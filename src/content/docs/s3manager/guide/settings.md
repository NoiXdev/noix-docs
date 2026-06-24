---
title: Settings
description: Configure S3 Manager appearance, language, default presigned-link expiry, and update checks from the Settings screen.
sidebar:
  order: 12
---

The **Settings** screen lets you customise how S3 Manager looks and behaves, and provides access to app information, update checks, and open-source license attributions.

## Appearance

Choose the colour theme for the interface:

| Option | Effect |
|---|---|
| **System** (default) | Follows your operating system's light/dark mode preference |
| **Light** | Forces light mode |
| **Dark** | Forces dark mode |

The change takes effect immediately.

## Language

Choose the interface language. **System** (default) uses the language your operating system reports. You can also pick a language explicitly:

| Value | Language |
|---|---|
| `system` | Follow OS language (default) |
| `en` | English |
| `de` | Deutsch |
| `fr` | Français |
| `pl` | Polski |
| `nl` | Nederlands |
| `ro` | Română |

## Default link expiry

Sets the default expiry duration used when generating presigned GET links. See [Presigned Links](/s3manager/guide/presigned-links/) for how presigned links work.

| Option | Duration |
|---|---|
| 1 hour (default) | 3 600 seconds |
| 24 hours | 86 400 seconds |
| 7 days | 604 800 seconds |

The 7-day limit matches the maximum that Amazon S3 allows for presigned URLs signed with IAM credentials.

## About

The **About** section shows read-only information about this installation:

| Field | What it shows |
|---|---|
| **Version** | The installed app version |
| **Secrets encryption** | Whether the OS keychain is available to encrypt stored credentials. Shows "Enabled" when the keychain is available, or "Unavailable" when it is not. |
| **Accounts** | The number of accounts currently configured |

## Update checks

Click **Check for updates** to query the release endpoint immediately. S3 Manager will report one of the following:

- **Up to date** — you are already on the latest version.
- **Update available: vX.Y.Z** — a newer version exists. Click the download link to open the release page in your browser and download the installer.
- An error message if the check could not reach the release endpoint.

Enable **Auto-check for updates** to have S3 Manager check automatically in the background. When a new version is found a notification appears in the app. See [Updating](/s3manager/getting-started/updating/) for more detail on the update process.

## Open-source licenses

At the bottom of the Settings screen, click **Show licenses (N)** to expand a list of the open-source packages bundled with S3 Manager, including their license types and copyright notices. Click **Hide licenses** to collapse the list.
