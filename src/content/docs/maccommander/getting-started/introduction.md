---
title: Introduction
description: What MacCommander is, what it keeps on your Mac, and a tour of its features.
sidebar:
  order: 1
---

MacCommander is a native file manager for the Mac and an alternative to the Finder. It is built for people who move files all day: browse your disks, iCloud Drive, cloud accounts and network shares in one window, copy between two folders side by side, look inside archives without unpacking them, and convert a photo, a song or a video from the context menu.

MacCommander is available in English, German, Polish and French. It follows the language of your Mac unless you pick one under **Settings → General → Language**.

## What stays on your Mac

MacCommander has no account, no cloud of its own and no telemetry. It only asks GitHub once a day whether a new release is out, and you can turn that off. Passwords for network shares live in the macOS Keychain, in the same items the Finder uses. Saved shares, favorites and settings are stored on your Mac. See [Data and privacy](/maccommander/reference/data-and-privacy/) for every location.

## Features

| Feature | Description |
|---|---|
| **[Browser](/maccommander/guide/browsing/)** | A sidebar with Favorites, Cloud, Locations, Network and Tags; a sortable list with an optional checkbox column; Back and Forward, a path bar, Go to Folder and hidden files on request. |
| **[Dual-pane mode](/maccommander/guide/dual-pane/)** | Opt-in: two folders side by side with Total Commander keys. F5 copies, F6 moves, F7 makes a folder, F8 moves to the Trash, Tab switches panes. |
| **[File operations](/maccommander/guide/file-operations/)** | Copy, move, duplicate, rename and trash, all with undo. Running operations show progress in a strip at the bottom; conflicts ask Keep Both, Replace, Skip or Stop. Open With rules pick the app per file extension, inside MacCommander only. |
| **[Network shares](/maccommander/guide/network-shares/)** | SMB, AFP, NFS and WebDAV shares in the sidebar with their live status, automatic reconnect and sign-in through the Keychain. |
| **[Archives](/maccommander/guide/archives/)** | Browse ZIP, TAR, 7z, RAR and more like folders, open or preview single entries, extract, or compress a selection to ZIP. |
| **[Convert](/maccommander/guide/convert/)** | Images, audio, video, documents and archives from the context menu, plus BIN/CUE to ISO. A few formats need ffmpeg from Homebrew. Results never overwrite anything, and ⌘Z removes them. |
| **[Preview](/maccommander/guide/preview/)** | A preview pane with Quick Look and a live Markdown preview. |
| **[Search and tags](/maccommander/guide/search-and-tags/)** | Search by name in a folder and its subfolders; Finder tags in the sidebar, the context menu and Get Info, with tags you can create, rename, recolor and delete. |
| **[System integration](/maccommander/guide/system-integration/)** | Open in Terminal or iTerm, let other apps' “Show in Finder” open MacCommander, and bring it to the front with a global hotkey. |

## Known limitations

- **Folders opened elsewhere still open in the Finder.** macOS doesn't let another app become the default for folders, so Spotlight, `open <folder>` and Dock stacks keep using the Finder.
- **Open and Save dialogs, the desktop and the Trash** belong to the system and stay with the Finder.
- **Version 0.1.1 runs on Apple silicon only.** Later releases run on Intel Macs too.

## Next steps

- [Install MacCommander](/maccommander/getting-started/installation/) on macOS 15 or newer.
- [Take the first steps](/maccommander/getting-started/first-steps/): the window, Full Disk Access and the settings worth a look.
