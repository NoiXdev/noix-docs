---
title: Settings
description: Every option in the MacCommander Settings window, section by section, with its default.
sidebar:
  order: 2
---

Open **Settings** with ⌘,. The sections are listed on the left; the window can be resized and keeps its size. Changes apply at once; there is no Save button.

## General

| Setting | Default | What it does |
|---|---|---|
| Language | System | English, Deutsch, Polski or Français. **System** follows the language of your Mac. A change takes effect after a relaunch; **Relaunch MacCommander** appears until then. The same choice is in **System Settings → General → Language & Region → Applications**. |
| New windows open | Home | The folder new windows start in. **Choose…** picks another; **Home** resets it. If the folder no longer exists, Home is used. |
| Default name for new files | Empty | Name for **New Empty File**. Left empty, the name follows the language: `untitled.txt`, `Neue Datei.txt`, `sans titre.txt` or `bez nazwy.txt`. An invalid name falls back to that name. |
| Use MacCommander for “Show in Finder” | Off | Other apps' “Show in Finder” opens MacCommander. See [System integration](/maccommander/guide/system-integration/#use-maccommander-for-show-in-finder). |
| Check for updates automatically | On | Looks for a new release at launch, at most once a day. See [Updates](/maccommander/getting-started/installation/#updates). |
| Updates | — | **Check Now** looks right away and always shows the result. |
| Full Disk Access | — | **Full Disk Access…** shows the hint for granting it again. |

## View

| Setting | Default | What it does |
|---|---|---|
| Row size | Default | **Compact** (shorter rows), **Default** or **Large** (taller rows with bigger icons). Applies to every file list at once. |
| Show checkbox column | On | A checkbox per row that mirrors the selection. |
| Show hidden files | Off | Shows files that start with a dot. Same as ⇧⌘. |
| Enable dual-pane mode | Off | Adds a second folder pane to windows. See [Dual-pane mode](/maccommander/guide/dual-pane/). |

Whether the preview pane is shown isn't a setting; toggle it with ⇧⌘P.

## Open With

Rules that pick the app for a file extension, inside MacCommander only. See [Open With rules](/maccommander/guide/file-operations/#open-with-rules).

| Part | What it does |
|---|---|
| Rule list | One row per extension, sorted: the extension, the app, and a remove button. Click the app to choose another one. A rule whose app is gone shows **Not installed**. |
| Extension and **Choose App…** | Type an extension (`md` or `.md`), then pick the app. A rule for an extension that already has one replaces it. |

None by default. Without a rule, files open with the app macOS assigns.

## Terminal

| Setting | Default | What it does |
|---|---|---|
| Terminal app | iTerm if installed, else Terminal | The app for **Open in Terminal**. |

## Shortcuts

| Setting | Default | What it does |
|---|---|---|
| Global hotkey | None | Brings MacCommander to the front from anywhere. See [System integration](/maccommander/guide/system-integration/#global-hotkey). |

## Sidebar

| Setting | Default | What it does |
|---|---|---|
| Show in Sidebar: Favorites, Cloud, Locations, Network, Tags | All on | Hides or shows each sidebar section. |
| Hidden Tags | — | Tags you removed from the sidebar, each with a **Show** button. |

## Tags

All tags with their color. For your own tags: a color picker, **Rename…** and **Delete…**. Every tag has a **Show in Sidebar** checkbox. **New Tag…** adds one. See [Search and tags](/maccommander/guide/search-and-tags/#managing-tags).

## Network

Your saved shares with their status, and the buttons **Connect**, **Disconnect**, **Edit…**, **Remove…** and **Connect to Server…**. Connecting from here doesn't open a window. See [Network shares](/maccommander/guide/network-shares/).
