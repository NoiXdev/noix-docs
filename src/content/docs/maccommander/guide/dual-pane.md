---
title: Dual-pane mode
description: Show two folders side by side and copy or move between them with Total Commander keys.
sidebar:
  order: 2
---

Dual-pane mode puts a second folder next to the first one in the same window, the way Total Commander and other two-panel file managers do. It is off by default.

## Switch it on

1. Open **Settings → General**.
2. Turn on **Enable dual-pane mode**.

From then on, each window can switch between one and two panes:

| Command | Shortcut |
|---|---|
| View → Single Pane | ⌘1 |
| View → Dual Pane | ⌘2 |
| View → Swap Panes | — |
| View → Same Folder in Other Pane | — |

The toolbar gets a **Dual Pane** button too. Turning the setting off makes every window single-pane again.

## The active pane

One pane is active at a time; that is where the toolbar, the menus and the search field act. Click into a pane or press **Tab** (⇧Tab backwards) to switch. Each pane has its own path bar and history.

The preview pane remembers separately whether it is shown in single-pane and in dual-pane windows.

## Keys

The function keys act on the selection in the active pane. They work without modifier keys.

| Key | Action |
|---|---|
| F5 | Copy to the other pane |
| F6 | Move to the other pane |
| F7 | New folder |
| F8 | Move to Trash |
| Tab / ⇧Tab | Switch panes |

F7 and F8 work in single-pane mode too. The File menu has the same commands as **Copy to Other Pane** (⌘5) and **Move to Other Pane** (⌘6).

:::note
On many Mac keyboards the F-keys control brightness and volume. Hold **fn** while pressing them, or switch **System Settings → Keyboard → Keyboard Shortcuts → Function Keys → Use F1, F2, etc. keys as standard function keys** on.
:::

## Copying and moving between panes

F5 or F6 opens a sheet that names the target, for example **Copy “Report.pdf” to:**, with the other pane's folder filled in. Change the path if you want to, then press **OK**. The copy then runs like any other: with the [conflict dialog](/maccommander/guide/file-operations/#conflicts), progress in the operations strip and undo.

Nothing happens, apart from a beep, when:

- nothing is selected, or
- the other pane doesn't show a regular folder, for example while it shows search results, the inside of an archive or a disconnected share.

Drag and drop and the context menu work between the panes too. Right-click a selection for **Copy to Other Pane** and **Move to Other Pane**.

## From an archive

Inside an archive, F5 extracts the selected entries into the other pane's folder. Moving out of an archive isn't possible, because archives are read-only. See [Archives](/maccommander/guide/archives/).
