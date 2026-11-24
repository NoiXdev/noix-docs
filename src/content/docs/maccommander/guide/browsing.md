---
title: Browsing
description: The MacCommander sidebar, the file list with its columns and checkboxes, the path bar and the Go menu.
sidebar:
  order: 1
---

## Sidebar

The sidebar has five sections, in this order. Hide any of them under **Settings → Sidebar → Show in Sidebar**.

### Favorites

Home, Desktop, Documents, Downloads and Applications to start with.

- **Add a folder:** drag it from the list onto the **Favorites** header or between two favorites.
- **Reorder:** drag a favorite to its new place.
- **Remove:** right-click it and choose **Remove from Sidebar**.

A favorite whose folder no longer exists is dimmed. Clicking it offers to remove it.

### Cloud

iCloud Drive first, then one row per cloud account that macOS knows about, such as OneDrive, Google Drive, Dropbox, Box, Proton Drive, Nextcloud or ownCloud. Each row is named “Provider – account” and shows its state:

| Sign | Meaning |
|---|---|
| Green dot | Connected. |
| Hollow dot | The provider's app isn't running, so changes don't sync. Right-click and choose **Open <Provider>**. |
| Crossed-out cloud, row dimmed | macOS doesn't know this folder as an account. It may be left over from a removed account. |

The section only appears when iCloud Drive or at least one cloud account exists.

### Locations

Your startup disk and other mounted local volumes. Ejectable disks have an eject button.

### Network

Your saved network shares with their status, or a **Connect to Server…** row when you have none. See [Network shares](/maccommander/guide/network-shares/).

### Tags

Finder's color tags and your own tags. Click one to list every file with that tag. See [Search and tags](/maccommander/guide/search-and-tags/).

### Dropping onto the sidebar

Drop files onto a favorite, iCloud Drive, a cloud account or a volume to move or copy them there. The same rules apply as in the list: see [Drag and drop](/maccommander/guide/file-operations/#drag-and-drop).

## File list

- **Open** a folder or file with a double-click or ⌘↓ (⌘O works too). ⌘↑ goes to the enclosing folder.
- **Expand** a folder in place with → and collapse it with ←.
- **Rename** with Return.
- **Quick Look** with Space.
- **Sort** by clicking a column header, or right-click empty space and choose **Sort By**. Name, ascending, is the default.

### Columns

Name, Date Modified, Size, Kind and Tags are shown by default; Date Created and Date Added can be added by right-clicking a column header. A Location column appears only while you [search](/maccommander/guide/search-and-tags/). Column widths, order and sorting apply to all windows.

### Checkbox column

A column of checkboxes that mirrors the selection, handy for picking files by mouse without holding ⌘. The header checkbox selects all or none. It is on by default; switch it off under **View → Show Checkbox Column** or in **Settings → View**.

### Hidden files

Show files that start with a dot with ⇧⌘. or the eye button in the toolbar. The setting applies to all windows.

### Refreshing

Local folders update on their own when something changes. Folders on network shares refresh when the window becomes active. ⌘R refreshes at any time.

## Tabs

Like the Finder, a window can hold several tabs, and each tab is a browser of its own with its folder, history and panes.

- **File → New Tab** (⌘T) opens a tab at the folder new windows start in (**Settings → General → New windows open**).
- **Open in New Tab** in the context menu of a folder opens that folder in a tab, in the file list and for Favorites and Cloud in the sidebar. With several folders selected, each gets its own tab.
- ⌘-double-click a folder to open it in a new tab. Files open as usual.

Switching with ⌃Tab, dragging a tab out into its own window and **Window → Merge All Windows** work as in any Mac app. Tabs come back when you relaunch MacCommander.

## Path bar

The path bar above the list shows where you are. Click a segment to go there. Right-click a segment for **Copy Path**.

## Go menu

| Command | Shortcut |
|---|---|
| Back | ⌘[ |
| Forward | ⌘] |
| Enclosing Folder | ⌘↑ |
| Go to Folder… | ⇧⌘G |
| Connect to Server… | ⌘K |
| Home | ⇧⌘H |
| Desktop | ⇧⌘D |
| Downloads | ⌥⌘L |
| Applications | ⇧⌘A |

**Go to Folder** takes a path such as `~/Projects` or `/Volumes/NAS/Share`, and also paths inside an archive.
