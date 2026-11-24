---
title: File operations
description: Copy, move, duplicate, rename and trash in MacCommander, with conflict handling, progress, undo, Get Info and drag and drop.
sidebar:
  order: 3
---

## Copy, cut and paste

| Command | Shortcut |
|---|---|
| Copy | ⌘C |
| Cut | ⌘X |
| Paste | ⌘V |
| Move Item Here | ⌥⌘V |

**Cut** only marks the items; they move when you paste. **Move Item Here** pastes copied items as a move, the way the Finder does. Files copied in the Finder paste in MacCommander and the other way round.

## New, duplicate, rename, trash

| Command | Shortcut | Notes |
|---|---|---|
| New Folder | ⇧⌘N or F7 | Named “untitled folder”, then “untitled folder 2”. |
| New Empty File | ⌥⌘N | Named after **Settings → General → Default name for new files** (`untitled.txt`). |
| Duplicate | ⌘D | “name copy.ext”, then “name copy 2.ext”. |

The generated names follow the app's language, with the Finder's wording: in German “Neuer Ordner”, “Neue Datei.txt” and “Bericht Kopie.txt”; in Polish “folder bez nazwy” and “raport-kopia.txt”; in French “dossier sans titre” and “rapport copie.txt”. A copy made in another language still counts on: “report copy.txt” duplicated in German becomes “report Kopie 2.txt”. A name you typed in Settings stays as you typed it.
| Rename | Return | Inline, in the list. |
| Move to Trash | ⌘⌫ or F8 | Into your Trash; undo puts the items back. |

A new folder or file goes straight into rename mode. Right-click a folder and choose **New Folder** or **New Empty File** to create it inside that folder. Names can't be empty or contain “/” or “:”.

## Conflicts

When an item with the same name already exists in the target, MacCommander asks:

| Button | Effect |
|---|---|
| **Keep Both** (Return) | The new item gets a number: “name 2.ext”. |
| **Replace** | The existing item goes to the Trash and the new one takes its place. |
| **Skip** | This item is left out. |
| **Stop** (Esc) | The operation ends here. |

When more items follow, **Apply to All** uses your answer for the rest.

## Operations strip

A copy, move, duplicate, trash, compress, extract or conversion that runs for more than half a second gets a row in the strip at the bottom of the window. It shows what is happening, a progress bar and how much is done. **✕** stops it.

If you quit while operations run, MacCommander asks whether to cancel them.

## Undo

⌘Z undoes the last file operation, and the Edit menu says which one: **Undo Copy of “x”**, **Undo Move to Trash**, **Undo Rename** and so on. Undo covers rename, new folder and file, copy, move, duplicate, trash, compress, convert and extract. MacCommander remembers the last 50.

- Undoing a copy, a new item or a conversion moves the created items to the Trash.
- Undoing a replace brings the replaced item back from the Trash.
- Undo never overwrites. If an item has changed or something else is in its place, undo stops with a message.

## Copy Path

| Command | Shortcut |
|---|---|
| Edit → Copy Path | ⌥⌘C |
| Edit → Copy Folder Path | ⌥⇧⌘C |

**Copy Path** puts the paths of the selected items on the clipboard, one per line. **Copy Folder Path** copies the path of the folder you are in.

## Get Info

⌘I opens an info window for each selected item, or for the current folder when nothing is selected. It shows kind, size, created and modified dates and where the item is. A folder's size is calculated while you watch. Tags can be added and removed right there.

## Open With

Right-click a file and choose **Open With** for the list of apps that can open it. The default app is marked “(default)”; **Other…** lets you pick any app.

### Open With rules

A rule picks the app for one file extension, for example `.md` always in Typora. It applies only inside MacCommander: the Finder and other apps keep the app macOS assigns.

1. Open **Settings → Open With**.
2. Type the extension, with or without the dot.
3. Click **Choose App…** and pick the app.

A rule is used when you open a file by double-click or ⌘↓, in search results, and for files opened from inside an archive. With several files, each goes to the app of its own extension. **Open With** then marks the rule's app “(default)”; when the selected files would go to different apps, no app is marked.

- Only the last extension counts: `archive.tar.gz` follows a rule for `gz`. Upper and lower case don't matter.
- Folders and packages such as `.app` or `.rtfd`, and archives MacCommander opens as folders, are never affected.
- If a rule's app is gone, files open with the app macOS assigns and the rule shows **Not installed** in Settings.

## Reveal in Finder

**Reveal in Finder** in the context menu always opens the Finder, even when MacCommander handles “Show in Finder” for other apps.

## Drag and drop

| Where | What happens |
|---|---|
| Same volume | Move |
| Different volume | Copy |
| Holding ⌥ | Copy |
| Holding ⌘ | Move |

Drop onto a folder row to put the items into that folder; drop anywhere else in the list to put them into the folder you are in. Dragging works between windows, panes, the sidebar, the Finder and other apps.

Entries dragged out of an archive are always copied: they are extracted where you drop them.
