---
title: Archives
description: Browse ZIP, TAR, 7z, RAR and other archives like folders in MacCommander, open single entries, extract and compress.
sidebar:
  order: 5
---

MacCommander opens archives like folders. You can look around, preview and open single files and extract what you need without unpacking the whole archive first.

## Formats

| Opens like a folder | Formats |
|---|---|
| On double-click | ZIP, TAR, TGZ / TAR.GZ, TBZ / TBZ2 / TAR.BZ2, TXZ / TAR.XZ, 7z, RAR |
| With **Browse Contents** in the context menu | DOCX, XLSX, PPTX, ODT, ODS, ODP, Pages, Numbers, Keynote, EPUB, JAR, IPA, APK, XPI, PKG, XAR, ISO, CPIO |

The second group are files that are archives inside but usually open in their own app, so double-click still does that.

Archives are read-only: you can't add, rename or delete entries. Search inside an archive isn't available.

## Inside an archive

- **Open** an entry with a double-click. MacCommander extracts it to a temporary folder and opens it in its default app. Changes you make there are not written back into the archive.
- **Quick Look** an entry with Space, or see it in the [preview pane](/maccommander/guide/preview/).
- Files starting with a dot and `__MACOSX` folders are hidden unless you show hidden files.

## Extract

| Command | Where it goes |
|---|---|
| **Extract All Here** (on the archive) | Next to the archive. |
| **Extract All…** (on empty space inside the archive) | A folder you pick. |
| **Extract to “Folder”** (on entries) | The folder that holds the archive. |
| **Extract To…** (on entries) | A folder you pick. |
| Drag entries out | Where you drop them, including the Finder. |
| F5 in [dual-pane mode](/maccommander/guide/dual-pane/) | The other pane's folder. |

When an archive holds a single item at the top, it arrives as is. Several items arrive in a new folder named after the archive, for example `assets` for `assets.tar.gz`.

Extraction runs like a copy: with the [conflict dialog](/maccommander/guide/file-operations/#conflicts), progress and undo. Entries that try to write outside the target folder are refused. Extracted files keep the quarantine flag of a downloaded archive, so macOS still checks them.

**Open with Archive Utility** hands the archive to the macOS tool instead.

## Password-protected archives

Opening an encrypted archive shows **Enter Password…**. MacCommander keeps the password in memory until you quit, so you only type it once per session. It is never saved to disk.

## Compress

Select one or more items in the same folder, right-click and choose **Compress**.

- One item becomes `name.zip`.
- Several items become `Archive.zip`, then `Archive 2.zip`. The name follows the app's language: `Archiv.zip` in German, `Archiwum.zip` in Polish.

Existing files are never overwritten. ⌘Z removes the archive again.
