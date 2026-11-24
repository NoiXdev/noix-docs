---
title: Search and tags
description: Search by name in MacCommander, list files by tag, and create, rename, recolor and delete Finder tags.
sidebar:
  order: 8
---

## Search

Type into the search field in the toolbar (⌘F). MacCommander searches the folder you are in and all its subfolders, in the active pane.

- The search starts a moment after you stop typing. The path bar says **Searching “text” in Folder**.
- It matches **names only**. Case and accents don't matter: `cafe` finds `Café.txt`.
- The text is matched as typed. Characters such as `*` and `?` are not wildcards.
- Results get a **Location** column that shows where each one is.
- Hidden files are included only while hidden files are shown. The contents of app bundles and other packages are skipped.
- Back (⌘[) or opening another folder ends the search.

On local disks the search uses Spotlight and falls back to going through the folders itself if Spotlight finds nothing. On network shares it always goes through the folders, which can take longer.

A search stops at 10,000 results and asks you to narrow it down.

## Tags

MacCommander uses Finder tags, so tags you set in one app show up in the other.

### Assigning tags

Right-click items and open **Tags**. A tag that all selected items have is checked; click it to remove it from all of them. Click any other tag to add it to all of them. **New Tag…** at the bottom creates a tag. You can also edit tags in [Get Info](/maccommander/guide/file-operations/#get-info) (⌘I).

The **Tags** column shows each item's tags as colored dots.

### Files with a tag

Click a tag in the sidebar to list every file on your Mac that has it. The path bar says **Tag: Name**.

### Managing tags

Right-click a tag in the sidebar, or use **Settings → Tags**:

| Command | What it does |
|---|---|
| New Tag… | Creates a tag with a name and a color. |
| Rename Tag… | Renames the tag on every file that has it. Renaming to an existing tag's name merges the two. |
| Color | Gray, green, purple, blue, yellow, red, orange or none. |
| Delete Tag… | Removes the tag from every file that has it. |
| Remove Tag from Sidebar | Hides the tag in the sidebar. Bring it back under **Settings → Sidebar → Hidden Tags** or with **Show in Sidebar** in **Settings → Tags**. |

Rename, recolor and delete are for your own tags. The seven standard color tags can only be shown or hidden.

:::caution
Renaming or deleting a tag changes every file in your home folder that Spotlight finds with it. Files Spotlight doesn't index, for example on network shares, keep the old tag.
:::
