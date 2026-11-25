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
| **Start in the background** | Off | On, off. Radarix starts without opening the main window. |
| **Hide from the Dock when the window is closed** | Off | On, off. |
| **Layout** | **Sidebar** | **Sidebar**, **Single list** |
| **Show description** | **In a window** | **In a window**, **In the sidebar** |
| **Refresh every** | 5 minutes | 2, 5, 10, 15 or 30 minutes |
| **Bot items** | **Badge** | **Badge**, **Own group**, **Hidden** |
| **Notify about bot items** | Off | On, off |
| **Notify about updated items** | Off | On, off |
| **Check for updates** | On | On, off |

### Start in the background

Radarix starts without opening the main window. It still runs in the menu bar and syncs. A launch at login never opens the main window. Clicking the Dock icon, or starting Radarix again while it runs, opens the main window as usual.

### Hide from the Dock when the window is closed

When no Radarix window is open, the Dock icon goes away and Radarix stays in the menu bar. The main window, the description window and Settings count as Radarix windows. A minimized window keeps the icon. The icon returns when you open a window, and at once when you turn the setting off.

### Show description

- **In a window**: **Show description** opens the description in its own window.
- **In the sidebar**: the description is shown in the detail pane, under the item. The button there reads **Open in window**. Pressing Space or choosing **Show Description** in the context menu still opens the window.

### Kept across launches

Radarix remembers these main window choices when you quit.

| Choice | Where | Default |
|---|---|---|
| Filter chips: **New**, **Updated**, **Unassigned**, **Assigned to me**, **Review requested**, **Pull requests**, **Issues** | Above the list | **New** and **Updated** on, the rest off |
| **Bots** chip | Above the list, with **Own group** | Off |
| **Group by repository** | Toolbar, with **All** selected in the sidebar layout | Off |
| Period in the repository info window: **7 days**, **30 days** or **90 days** | Repository info window | **30 days** |

See [Main window](/radarix/guide/main-window/#filters) and [Repository info](/radarix/guide/repository-info/#in-the-last-period).

### Bot items

Radarix recognizes items opened by bots such as Dependabot or Renovate. They follow the same new, updated and seen rules.

- **Badge**: shown like any item, with a badge naming the bot.
- **Own group**: left out of the main list and shown under the **Bots** chip.
- **Hidden**: not listed and not counted in the menu bar.

### Refresh

Radarix syncs in the background at the chosen interval, also while no window is open. **Refresh** syncs now. Radarix asks GitHub only for what changed, so repositories that are quiet cost little of your rate limit. When GitHub's limit is reached or GitHub cannot be reached, Radarix keeps showing the last data and says so.
