---
title: Changelog
description: Release history for S3 Manager — links to the canonical CHANGELOG on GitHub.
sidebar:
  order: 5
---

The canonical changelog is maintained in the S3 Manager repository and follows [Keep a Changelog](https://keepachangelog.com/) conventions with [Conventional Commits](https://www.conventionalcommits.org/) and [Semantic Versioning](https://semver.org/). It is generated automatically by `conventional-changelog`.

**View the full changelog on GitHub:**
[CHANGELOG.md](https://github.com/NoiXdev/s3Manager/blob/main/CHANGELOG.md)

## 1.7.0 (2026-12-22)

A new interface for the whole app:

- **New layout**: a sidebar with the account picker, a bucket tree, the sections Dashboard, Files, Sync, Accounts and Settings, and a task tray at the bottom.
- **Task tray**: follow every upload, download and sync from any screen, grouped by state, with cancel and try again. Up to four uploads run at once; finished tasks clear after 10 seconds.
- **Files**: upload whole folders, drag files and entries onto folders, breadcrumbs and the bucket tree, act on a selection, and load large folders as you scroll. **F5** reloads the current screen's data.
- **Detail panel** with tabs for details, versions, permissions, metadata and retention; the separate metadata and permissions dialogs are gone.
- **Bucket settings page** for CORS (form or JSON), versioning and Object Lock, opened from the Files toolbar or the bucket tree.
- **Safer moves and renames**: an existing name at the destination is never overwritten; the move or rename is refused instead.
- **Uploads** report files that could not be read.
- **Sync** keeps running, and keeps its progress, when you leave the Sync screen.
- **Settings**: filter the open-source licenses.


Key additions in earlier releases:

| Version | Highlights |
|---|---|
| 1.6.0 | Bucket versioning: turn it on or off per bucket, and list, download, restore or delete an object's versions; sortable columns in the file list |
| 1.5.0 | Install an update from the app with **Download & install**; icons on the import and export buttons |
| 1.4.1 | Maintenance release with updated dependencies |
| 1.4.0 | Encrypted account export/import (AES-256-GCM + scrypt), import duplicate handling (skip/copy/replace) |
| 1.3.0 | Check for updates — automatic daily check on startup with a download link and opt-in toggle |
| 1.2.1 | Fix for a crash of the installed app on startup |
| 1.2.0 | Searchable account and bucket selectors, quick-add account dialog, app logo in sidebar |
| 1.1.0 | Account edit, path-style addressing, dark mode, i18n (de/fr/pl/nl/ro), Object Lock, CORS editor, Sync, metadata editor, ACLs, presigned upload links, and more |
| 1.0.0 | Initial release |

:::note
This page summarizes recent releases for quick reference. For the complete history with commit links, see the [CHANGELOG on GitHub](https://github.com/NoiXdev/s3Manager/blob/main/CHANGELOG.md).
:::
