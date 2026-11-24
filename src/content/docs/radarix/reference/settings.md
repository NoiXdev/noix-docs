---
title: Settings
description: Every setting in Radarix with its default, in the Accounts, Repositories and General tabs.
sidebar:
  order: 1
---

Open **Radarix → Settings…** or choose **Settings…** in the menu bar popover. There are three tabs.

## Accounts

See [Accounts](/radarix/guide/accounts/): **Sign in with GitHub**, **Advanced** for a personal access token, **Add account…**, **Sign in again**, **Remove** and **Reset all data…**.

## Repositories

See [Repositories](/radarix/guide/repositories/).

| Setting | Default |
|---|---|
| Owner mode: **Off**, **All**, **Only selected** | **Off** |
| **Show archived repositories** | Off |
| Notifications bell, per repository | On |

## General

| Setting | Default | Options |
|---|---|---|
| **Open at login** | Off | On, off. If macOS needs your approval, **Open Login Items** takes you to System Settings. |
| **Layout** | **Sidebar** | **Sidebar**, **Single list** |
| **Refresh every** | 5 minutes | 2, 5, 10, 15 or 30 minutes |
| **Bot items** | **Badge** | **Badge**, **Own group**, **Hidden** |
| **Notify about bot items** | Off | On, off |
| **Notify about updated items** | Off | On, off |
| **Check for updates** | On | On, off |

### Kept across launches

Radarix remembers these main window choices when you quit.

| Choice | Where | Default |
|---|---|---|
| Filter chips: **New**, **Updated**, **Unassigned**, **Assigned to me**, **Review requested**, **Pull requests**, **Issues** | Above the list | **New** and **Updated** on, the rest off |
| **Bots** chip | Above the list, with **Own group** | Off |
| **Group by repository** | Toolbar, with **All** selected in the sidebar layout | Off |

See [Main window](/radarix/guide/main-window/#filters).

### Bot items

Radarix recognizes items opened by bots such as Dependabot or Renovate. They follow the same new, updated and seen rules.

- **Badge**: shown like any item, with a badge naming the bot.
- **Own group**: left out of the main list and shown under the **Bots** chip.
- **Hidden**: not listed and not counted in the menu bar.

### Refresh

Radarix syncs in the background at the chosen interval, also while no window is open. **Refresh** syncs now. Radarix asks GitHub only for what changed, so repositories that are quiet cost little of your rate limit. When GitHub's limit is reached or GitHub cannot be reached, Radarix keeps showing the last data and says so.
