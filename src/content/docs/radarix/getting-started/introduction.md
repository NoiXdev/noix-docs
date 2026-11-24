---
title: Introduction
description: What Radarix is, what it keeps on your Mac, and a tour of its features.
sidebar:
  order: 1
---

Radarix is a Mac app that watches your GitHub repositories for new and updated pull requests and issues. It keeps one list of what needs your attention, across all your repositories and accounts. It lives in the menu bar. It never decides for you what you have seen.

## What stays on your Mac

Radarix has no account of its own, no cloud and no telemetry. It talks only to GitHub. Tokens are kept in the macOS Keychain and nowhere else. Settings and what you have seen are stored on your Mac. GitHub never learns what you have marked as seen.

## How it works

Radarix shows every open pull request and issue in the repositories you choose. Each one is **new**, **updated** or **seen**:

| State | Meaning |
|---|---|
| **New** | The item appeared after you started watching the repository, and you have not seen it. |
| **Updated** | You have seen the item, and someone else has changed it since. |
| **Seen** | Neither of the above. |

When you start watching a repository, everything in it is already seen. Only items created afterwards are new. Your own activity never makes an item updated.

Nothing becomes seen by itself. Showing an item in a list, the menu bar popover, a notification or the widget does not mark it. See [Main window](/radarix/guide/main-window/#what-counts-as-seen) for what does.

## Features

| Feature | Description |
|---|---|
| **[Accounts](/radarix/guide/accounts/)** | Sign in with GitHub or with a personal access token. Add more than one account. |
| **[Repositories](/radarix/guide/repositories/)** | Choose per owner: nothing, all repositories, or only the ones you tick. |
| **[Main window](/radarix/guide/main-window/)** | The full list with a sidebar or as one grouped list, filters and a detail pane. |
| **[Menu bar](/radarix/guide/menu-bar/)** | An icon with a count and a popover for a quick look. |
| **[Notifications](/radarix/guide/notifications/)** | A notification for each new item, per repository. |
| **[Widget](/radarix/guide/widget/)** | A desktop widget in three sizes. |
| **[Updates](/radarix/guide/updates/)** | A daily check for a newer version. Nothing is installed for you. |

## Limits

- Radarix shows pull requests and issues only.
- It shows and links. To comment, assign or merge, open the item on GitHub.
- It works with github.com only.

## Next steps

- [Install Radarix](/radarix/getting-started/install/) on macOS 15 or newer.
- [Sign in](/radarix/getting-started/sign-in/) and choose your repositories.
